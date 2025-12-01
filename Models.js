var numVertices = 0; //生成顶点数组时计数
var points = [];
var colors = [];
var normalsArray = [];
var texCoordsArray = []; //顶点的纹理坐标属性数组texCoordsArray

// OBJ模型加载函数
function loadOBJModel(objString, scale) {
    // 重置数组
    points = [];
    colors = [];
    normalsArray = [];
    texCoordsArray = [];
    numVertices = 0;

    // 临时存储数组
    var tempVertices = [];
    var tempNormals = [];
    var tempTexCoords = [];

    // 处理后的数组（用于绘制）
    var processedVertices = [];
    var processedNormals = [];
    var processedTexCoords = [];

    // 解析OBJ文件
    var lines = objString.split('\n');

    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();

        if (line.length === 0 || line.charAt(0) === '#') {
            continue; // 跳过空行和注释
        }

        var parts = line.split(/\s+/);

        if (parts[0] === 'v') {
            // 顶点位置 (v x y z)
            var x = parseFloat(parts[1]) * scale;
            var y = parseFloat(parts[2]) * scale;
            var z = parseFloat(parts[3]) * scale;
            tempVertices.push(vec4(x, y, z, 1.0));

        } else if (parts[0] === 'vn') {
            // 法线 (vn x y z)
            var nx = parseFloat(parts[1]);
            var ny = parseFloat(parts[2]);
            var nz = parseFloat(parts[3]);
            tempNormals.push(vec4(nx, ny, nz, 0.0));

        } else if (parts[0] === 'vt') {
            // 纹理坐标 (vt u v)
            var u = parseFloat(parts[1]);
            var v = 1.0 - parseFloat(parts[2]); // 注意：WebGL的纹理坐标V轴是反向的
            tempTexCoords.push(vec2(u, v));

        } else if (parts[0] === 'f') {
            // 面 (f v1/vt1/vn1 v2/vt2/vn2 v3/vt3/vn3 ...)
            // 支持三角形和四边形

            var faceVertices = [];
            var faceNormals = [];
            var faceTexCoords = [];

            // 解析每个顶点
            for (var j = 1; j < parts.length; j++) {
                var vertexData = parts[j];
                var indices = vertexData.split('/');

                // 顶点索引 (从1开始)
                var vIdx = parseInt(indices[0]) - 1;
                if (vIdx < 0) vIdx = tempVertices.length + vIdx; // 处理负索引

                // 纹理坐标索引
                var vtIdx = -1;
                if (indices.length > 1 && indices[1] !== '') {
                    vtIdx = parseInt(indices[1]) - 1;
                    if (vtIdx < 0) vtIdx = tempTexCoords.length + vtIdx;
                }

                // 法线索引
                var vnIdx = -1;
                if (indices.length > 2 && indices[2] !== '') {
                    vnIdx = parseInt(indices[2]) - 1;
                    if (vnIdx < 0) vnIdx = tempNormals.length + vnIdx;
                }

                // 添加顶点位置
                if (vIdx >= 0 && vIdx < tempVertices.length) {
                    faceVertices.push(tempVertices[vIdx]);
                } else {
                    console.warn("顶点索引超出范围: " + vIdx);
                    faceVertices.push(vec4(0, 0, 0, 1));
                }

                // 添加纹理坐标
                if (vtIdx >= 0 && vtIdx < tempTexCoords.length) {
                    faceTexCoords.push(tempTexCoords[vtIdx]);
                } else {
                    // 使用默认纹理坐标
                    var defaultTexCoord = vec2(0, 0);
                    if (j === 1) defaultTexCoord = vec2(0, 0);
                    else if (j === 2) defaultTexCoord = vec2(1, 0);
                    else if (j === 3) defaultTexCoord = vec2(0, 1);
                    else defaultTexCoord = vec2(1, 1);
                    faceTexCoords.push(defaultTexCoord);
                }

                // 添加法线
                if (vnIdx >= 0 && vnIdx < tempNormals.length) {
                    faceNormals.push(tempNormals[vnIdx]);
                } else {
                    // 如果没有法线，后面会计算面法线
                    faceNormals.push(vec4(0, 0, 0, 0));
                }
            }

            // 处理面（分解为三角形）
            if (faceVertices.length >= 3) {
                // 如果是三角形
                if (faceVertices.length === 3) {
                    processedVertices.push(faceVertices[0]);
                    processedVertices.push(faceVertices[1]);
                    processedVertices.push(faceVertices[2]);

                    processedTexCoords.push(faceTexCoords[0]);
                    processedTexCoords.push(faceTexCoords[1]);
                    processedTexCoords.push(faceTexCoords[2]);

                    // 如果法线存在，使用法线；否则计算面法线
                    if (faceNormals[0][0] === 0 && faceNormals[0][1] === 0 && faceNormals[0][2] === 0) {
                        // 计算面法线
                        var v0 = faceVertices[0];
                        var v1 = faceVertices[1];
                        var v2 = faceVertices[2];
                        var edge1 = subtract(v1, v0);
                        var edge2 = subtract(v2, v0);
                        var normal = cross(vec3(edge1[0], edge1[1], edge1[2]),
                            vec3(edge2[0], edge2[1], edge2[2]));
                        normal = normalize(normal);
                        var faceNormal = vec4(normal[0], normal[1], normal[2], 0.0);

                        processedNormals.push(faceNormal);
                        processedNormals.push(faceNormal);
                        processedNormals.push(faceNormal);
                    } else {
                        processedNormals.push(faceNormals[0]);
                        processedNormals.push(faceNormals[1]);
                        processedNormals.push(faceNormals[2]);
                    }
                }
                // 如果是四边形，分解为两个三角形
                else if (faceVertices.length === 4) {
                    // 第一个三角形：顶点0,1,2
                    processedVertices.push(faceVertices[0]);
                    processedVertices.push(faceVertices[1]);
                    processedVertices.push(faceVertices[2]);

                    processedTexCoords.push(faceTexCoords[0]);
                    processedTexCoords.push(faceTexCoords[1]);
                    processedTexCoords.push(faceTexCoords[2]);

                    // 第二个三角形：顶点0,2,3
                    processedVertices.push(faceVertices[0]);
                    processedVertices.push(faceVertices[2]);
                    processedVertices.push(faceVertices[3]);

                    processedTexCoords.push(faceTexCoords[0]);
                    processedTexCoords.push(faceTexCoords[2]);
                    processedTexCoords.push(faceTexCoords[3]);

                    // 计算法线
                    if (faceNormals[0][0] === 0 && faceNormals[0][1] === 0 && faceNormals[0][2] === 0) {
                        // 计算面法线（使用第一个三角形计算）
                        var v0 = faceVertices[0];
                        var v1 = faceVertices[1];
                        var v2 = faceVertices[2];
                        var edge1 = subtract(v1, v0);
                        var edge2 = subtract(v2, v0);
                        var normal = cross(vec3(edge1[0], edge1[1], edge1[2]),
                            vec3(edge2[0], edge2[1], edge2[2]));
                        normal = normalize(normal);
                        var faceNormal = vec4(normal[0], normal[1], normal[2], 0.0);

                        // 为两个三角形的所有顶点添加相同的法线
                        for (var k = 0; k < 6; k++) {
                            processedNormals.push(faceNormal);
                        }
                    } else {
                        // 使用提供的法线
                        processedNormals.push(faceNormals[0]);
                        processedNormals.push(faceNormals[1]);
                        processedNormals.push(faceNormals[2]);
                        processedNormals.push(faceNormals[0]);
                        processedNormals.push(faceNormals[2]);
                        processedNormals.push(faceNormals[3]);
                    }
                }
                // 如果是更多顶点的多边形，分解为三角形扇形
                else {
                    for (var j = 1; j < faceVertices.length - 1; j++) {
                        processedVertices.push(faceVertices[0]);
                        processedVertices.push(faceVertices[j]);
                        processedVertices.push(faceVertices[j + 1]);

                        processedTexCoords.push(faceTexCoords[0]);
                        processedTexCoords.push(faceTexCoords[j]);
                        processedTexCoords.push(faceTexCoords[j + 1]);

                        // 计算每个三角形的法线
                        if (faceNormals[0][0] === 0 && faceNormals[0][1] === 0 && faceNormals[0][2] === 0) {
                            var v0 = faceVertices[0];
                            var v1 = faceVertices[j];
                            var v2 = faceVertices[j + 1];
                            var edge1 = subtract(v1, v0);
                            var edge2 = subtract(v2, v0);
                            var normal = cross(vec3(edge1[0], edge1[1], edge1[2]),
                                vec3(edge2[0], edge2[1], edge2[2]));
                            normal = normalize(normal);
                            var faceNormal = vec4(normal[0], normal[1], normal[2], 0.0);

                            processedNormals.push(faceNormal);
                            processedNormals.push(faceNormal);
                            processedNormals.push(faceNormal);
                        } else {
                            processedNormals.push(faceNormals[0]);
                            processedNormals.push(faceNormals[j]);
                            processedNormals.push(faceNormals[j + 1]);
                        }
                    }
                }
            }
        }
    }

    // 将处理后的数据存入全局数组
    for (var i = 0; i < processedVertices.length; i++) {
        points.push(processedVertices[i]);
        texCoordsArray.push(processedTexCoords[i]);
        normalsArray.push(processedNormals[i]);
        // 添加默认颜色（白色）
        colors.push(vec4(1.0, 1.0, 1.0, 1.0));
    }

    numVertices = points.length;

    console.log("OBJ模型加载完成，顶点数: " + numVertices);
    console.log("顶点数: " + points.length);
    console.log("纹理坐标数: " + texCoordsArray.length);
    console.log("法线数: " + normalsArray.length);

    // 检查纹理坐标范围
    if (texCoordsArray.length > 0) {
        var minU = texCoordsArray[0][0], maxU = texCoordsArray[0][0];
        var minV = texCoordsArray[0][1], maxV = texCoordsArray[0][1];
        for (var i = 1; i < Math.min(texCoordsArray.length, 10); i++) {
            var uv = texCoordsArray[i];
            minU = Math.min(minU, uv[0]);
            maxU = Math.max(maxU, uv[0]);
            minV = Math.min(minV, uv[1]);
            maxV = Math.max(maxV, uv[1]);
        }
        console.log("纹理坐标范围: U[" + minU + ", " + maxU + "], V[" + minV + ", " + maxV + "]");
    }

    return numVertices;
}

// 加载OBJ文件的函数
function loadOBJFromFile(url, scale, callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                var numPoints = loadOBJModel(xhr.responseText, scale);
                if (callback) callback(numPoints);
            } else {
                console.error('无法加载OBJ文件: ' + url);
                console.log('使用默认立方体作为后备');
                // 如果加载失败，使用默认立方体作为后备
                colorCube(1.0);
                if (callback) callback(numVertices);
            }
        }
    };
    xhr.onerror = function () {
        console.error('网络错误，无法加载OBJ文件: ' + url);
        console.log('使用默认立方体作为后备');
        colorCube(1.0);
        if (callback) callback(numVertices);
    };
    xhr.send(null);
}

// 为顶点着色器添加调试纹理坐标的函数
function initArrayBuffer(gl, sp, data, num, type, attribute) {
    var buff = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buff);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

    var attr = gl.getAttribLocation(sp, attribute);
    if (attr === -1) {
        console.warn("属性未找到: " + attribute);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        return;
    }

    gl.vertexAttribPointer(attr, num, type, false, 0, 0);
    gl.enableVertexAttribArray(attr);

    gl.bindBuffer(gl.ARRAY_BUFFER, null);
}

// 保留原有的几何体生成函数作为后备
function colorCube(scale) {
    numVertices = 0;
    points = [];
    colors = [];
    normalsArray = [];
    texCoordsArray = [];

    var vertexMC = scale;
    var vertices = [
        vec4(-vertexMC, -vertexMC, vertexMC, 1.0),
        vec4(-vertexMC, vertexMC, vertexMC, 1.0),
        vec4(vertexMC, vertexMC, vertexMC, 1.0),
        vec4(vertexMC, -vertexMC, vertexMC, 1.0),
        vec4(-vertexMC, -vertexMC, -vertexMC, 1.0),
        vec4(-vertexMC, vertexMC, -vertexMC, 1.0),
        vec4(vertexMC, vertexMC, -vertexMC, 1.0),
        vec4(vertexMC, -vertexMC, -vertexMC, 1.0)
    ];

    var vertexColors = [
        [1.0, 0.0, 0.0, 1.0],
        [0.0, 1.0, 0.0, 1.0],
        [0.0, 0.0, 1.0, 1.0],
        [1.0, 1.0, 0.0, 1.0],
        [1.0, 0.0, 1.0, 1.0],
        [0.0, 1.0, 1.0, 1.0],
        [0.5, 0.5, 0.5, 1.0],
        [1.0, 1.0, 1.0, 1.0]
    ];

    var texCoord = [
        vec2(0, 0),
        vec2(0, 1),
        vec2(1, 1),
        vec2(1, 0)
    ];

    function quad(a, b, c, d) {
        // 计算法线
        var t1 = subtract(vertices[b], vertices[a]);
        var t2 = subtract(vertices[c], vertices[b]);
        var normal = cross(vec3(t1[0], t1[1], t1[2]), vec3(t2[0], t2[1], t2[2]));
        normal = vec4(normal[0], normal[1], normal[2], 0.0);

        // 第一个三角形
        points.push(vertices[a]);
        colors.push(vertexColors[a]);
        normalsArray.push(normal);
        texCoordsArray.push(texCoord[0]);

        points.push(vertices[b]);
        colors.push(vertexColors[a]);
        normalsArray.push(normal);
        texCoordsArray.push(texCoord[1]);

        points.push(vertices[c]);
        colors.push(vertexColors[a]);
        normalsArray.push(normal);
        texCoordsArray.push(texCoord[2]);

        // 第二个三角形
        points.push(vertices[a]);
        colors.push(vertexColors[a]);
        normalsArray.push(normal);
        texCoordsArray.push(texCoord[0]);

        points.push(vertices[c]);
        colors.push(vertexColors[a]);
        normalsArray.push(normal);
        texCoordsArray.push(texCoord[2]);

        points.push(vertices[d]);
        colors.push(vertexColors[a]);
        normalsArray.push(normal);
        texCoordsArray.push(texCoord[3]);

        numVertices += 6;
    }

    quad(1, 0, 3, 2);
    quad(4, 5, 6, 7);
    quad(2, 3, 7, 6);
    quad(5, 4, 0, 1);
    quad(6, 5, 1, 2);
    quad(3, 0, 4, 7);

    return numVertices;
}

function plane(vscale) {
    numVertices = 0;
    var scale = vscale;

    var vertices = [
        vec4(scale, -0.5, scale, 1.0),
        vec4(-scale, -0.5, scale, 1.0),
        vec4(-scale, -0.5, -scale, 1.0),
        vec4(scale, -0.5, scale, 1.0),
        vec4(-scale, -0.5, -scale, 1.0),
        vec4(scale, -0.5, -scale, 1.0)
    ];

    var planeColors = [
        vec4(1.0, 1.0, 1.0, 1.0),
        vec4(1.0, 1.0, 1.0, 1.0),
        vec4(1.0, 1.0, 1.0, 1.0),
        vec4(1.0, 1.0, 1.0, 1.0),
        vec4(1.0, 1.0, 1.0, 1.0),
        vec4(1.0, 1.0, 1.0, 1.0),
    ];

    var planeNormls = [
        vec4(0.0, 1.0, 0.0, 0.0),
        vec4(0.0, 1.0, 0.0, 0.0),
        vec4(0.0, 1.0, 0.0, 0.0),
        vec4(0.0, 1.0, 0.0, 0.0),
        vec4(0.0, 1.0, 0.0, 0.0),
        vec4(0.0, 1.0, 0.0, 0.0)
    ];

    var planeTexCoords = [
        vec2(1, 0.0),
        vec2(0.0, 0.0),
        vec2(0.0, 1),
        vec2(1, 0.0),
        vec2(0.0, 1),
        vec2(1, 1)
    ];

    for (var i = 0; i < 6; ++i) {
        points.push(vertices[i]);
        colors.push(planeColors[i]);
        normalsArray.push(planeNormls[i]);
        texCoordsArray.push(planeTexCoords[i]);
    }

    numVertices += 6;
    return 6;
}