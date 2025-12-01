function configurePhongModelMeterialParameters(program) {

    var ambientStrength = 0.6; //ka - 增加到0.6
    var diffuseStrength = 0.8; //kd - 增加到0.8
    var specularStrength = 0.8; //ks - 增加到0.8

    var materialShininess = 64.0; //材质镜面反射抛光系数

    var lightColor = vec3(1.0, 1.0, 1.0); //入射光拟定为白光Id,Is采用之

    //----------传递材质的常量参数给shader--------------------------------------------------------
    gl.uniform1f(gl.getUniformLocation(program, "ambientKaStrength"), ambientStrength);
    gl.uniform1f(gl.getUniformLocation(program, "diffuseStrength"), diffuseStrength);
    gl.uniform1f(gl.getUniformLocation(program, "specularStrength"), specularStrength);
    gl.uniform1f(gl.getUniformLocation(program, "shininess"), materialShininess);

    gl.uniform3fv(gl.getUniformLocation(program, "lightColor"), flatten(lightColor));

}