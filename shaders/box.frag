#version 300 es
precision mediump float;

out vec4 FragColor;

uniform float ambientStrength, specularStrength, diffuseStrength, shininess;
uniform float lightIntensityMultiplier; // 新增：光照强度倍增器

in vec3 Normal; // 法向量
in vec3 FragPos; // 相机观察的片元位置
in vec2 TexCoord; // 纹理坐标
in vec4 FragPosLightSpace; // 光源观察的片元位置

uniform vec3 viewPos; // 相机位置
uniform vec4 u_lightPosition; // 光源位置    
uniform vec3 lightColor; // 入射光颜色

uniform sampler2D diffuseTexture; // 颜色贴图
uniform sampler2D normalTexture;  // 法线贴图（新增）
uniform sampler2D depthTexture;   // 深度贴图（用于阴影）
uniform samplerCube cubeSampler;  // 盒子纹理采样器（天空盒）

float shadowCalculation(vec4 fragPosLightSpace, vec3 normal, vec3 lightDir) {
    // 执行透视除法，将裁剪空间坐标转换为标准化设备坐标[-1, 1]
    vec3 projCoords = fragPosLightSpace.xyz / fragPosLightSpace.w;
    
    // 转换为[0,1]范围
    projCoords = projCoords * 0.5 + 0.5;
    
    // 从深度贴图中获取最近的深度值
    float closestDepth = texture(depthTexture, projCoords.xy).r;
    
    // 获取当前片元在光照空间中的深度值
    float currentDepth = projCoords.z;
    
    // 计算阴影偏移（减少阴影失真）
    float bias = max(0.05 * (1.0 - dot(normal, lightDir)), 0.005);
    
    // 检查当前片元是否在阴影中
    float shadow = 0.0;
    vec2 texelSize = 1.0 / vec2(textureSize(depthTexture, 0));
    
    // PCF（百分比渐近过滤）柔化阴影边缘
    for(int x = -1; x <= 1; ++x) {
        for(int y = -1; y <= 1; ++y) {
            float pcfDepth = texture(depthTexture, projCoords.xy + vec2(x, y) * texelSize).r;
            shadow += (currentDepth - bias) > pcfDepth ? 1.0 : 0.0;
        }
    }
    shadow /= 9.0;
    
    // 如果深度超过1.0（远平面），则不计算阴影
    if(projCoords.z > 1.0) {
        shadow = 0.0;
    }
    
    return shadow;
}       

void main() {
    // 采样纹理颜色
    vec3 TextureColor = texture(diffuseTexture, TexCoord).rgb;
    
    // 从法线贴图中获取法线（法线贴图中的值范围是[0,1]，需要映射到[-1,1]）
    vec3 normalFromMap = texture(normalTexture, TexCoord).rgb;
    normalFromMap = normalize(normalFromMap * 2.0 - 1.0);
    
    // 混合法线贴图中的法线和顶点法线
    vec3 norm = normalize(Normal + normalFromMap * 0.5);
    
    // 计算光照方向
    vec3 lightDir;
    if(u_lightPosition.w == 1.0) {
        lightDir = normalize(u_lightPosition.xyz - FragPos);
    } else {
        lightDir = normalize(u_lightPosition.xyz);
    }
    
    vec3 viewDir = normalize(viewPos - FragPos);
    vec3 reflectDir = reflect(-lightDir, norm);
    
    // 环境光
    vec3 ambient = ambientStrength * lightColor;
    
    // 漫反射
    float diff = max(dot(norm, lightDir), 0.0);
    vec3 diffuse = diffuseStrength * diff * lightColor;
    
    // 镜面反射
    float spec = pow(max(dot(viewDir, reflectDir), 0.0), shininess);
    vec3 specular = specularStrength * spec * lightColor;
    
    // 应用光照强度倍增器
    ambient *= lightIntensityMultiplier;
    diffuse *= lightIntensityMultiplier;
    specular *= lightIntensityMultiplier;
    
    // 计算光照反射颜色
    vec3 lightReflectColor = (ambient + diffuse + specular);
    
    // 计算阴影
    float shadow = shadowCalculation(FragPosLightSpace, norm, lightDir);
    
    // 组合颜色：考虑阴影和纹理
    vec3 resultColor = (1.0 - shadow) * lightReflectColor * TextureColor;
    
    // 添加少量环境光，使阴影区域不完全黑暗
    resultColor += ambient * TextureColor * 0.3;
    
    FragColor = vec4(resultColor, 1.0);
}