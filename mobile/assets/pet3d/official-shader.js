export function createOfficialBodyMaterial(THREE, tex, vp, skinHead, skinBody) {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: tex },
      shadowColor: { value: new THREE.Vector3().fromArray(vp.skinDarkColor || [1, 1, 1]) },
      brightColor: { value: new THREE.Vector3().fromArray(vp.skinLightColor || [0.9686275, 0.92549026, 0.8941177]) },
      lightDir: { value: new THREE.Vector3(0.55, 0.75, 0.5).normalize() },
      shadowThreshold: { value: vp.shadowThreshold ?? 0.5 },
      shadowFeather: { value: vp.shadowFeather ?? 0.01 },
      rimColor: { value: new THREE.Vector3().fromArray(vp.rimColor) },
      rimWidth: { value: vp.rimWidth ?? 0.4 },
      rimFeatherWidth: { value: vp.rimFeatherWidth ?? 0.01 },
      rimIntensityDark: { value: vp.rimIntensityDark ?? 0.5 },
      rimLightIntensity: { value: 0 },
      shadowAttenuation: { value: 1 },
      uSat: { value: 1.25 },
      uGamma: { value: 1.22 },
    },
    vertexShader: skinHead + `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPosition;
      void main() {
        vUv = uv;
        ${skinBody}
        vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
        vWorldPosition = worldPosition.xyz;
        vNormalW = normalize(mat3(modelMatrix) * objectNormal);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 shadowColor;
      uniform vec3 brightColor;
      uniform vec3 lightDir;
      uniform float shadowThreshold;
      uniform float shadowFeather;
      uniform vec3 rimColor;
      uniform float rimWidth;
      uniform float rimFeatherWidth;
      uniform float rimIntensityDark;
      uniform float rimLightIntensity;
      uniform float shadowAttenuation;
      uniform float uSat;
      uniform float uGamma;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPosition;
      void main() {
        vec4 mainTex = texture2D(map, vUv);
        vec3 N = normalize(vNormalW);
        #ifdef DOUBLE_SIDED
          N *= gl_FrontFacing ? 1.0 : -1.0;
        #endif
        float halfLambert = clamp(dot(N, normalize(lightDir)) * 0.5 + 0.5, 0.0, 1.0);
        float shadowMask = vUv.x < 0.0039 ? 1.0 : mainTex.g;
        float shadowInput = halfLambert * shadowMask * shadowAttenuation;
        float toon = smoothstep(
          1.0 - shadowThreshold - shadowFeather,
          1.0 - shadowThreshold,
          shadowInput
        );
        vec3 albedo = mainTex.rgb;
        vec3 col = albedo * mix(shadowColor, brightColor, toon);
        vec3 V = normalize(cameraPosition - vWorldPosition);
        float fresnel = clamp(1.0 - dot(N, V), 0.0, 1.0);
        float rim = smoothstep(0.0, 1.0,
          clamp((rimWidth * fresnel - 0.2) / max(rimFeatherWidth, 0.001), 0.0, 1.0));
        float rimLight = rim * mix(rimIntensityDark, 1.0, toon) * rimLightIntensity * 0.5;
        col += rimColor * rimLight;
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(lum), col, uSat);
        col = pow(max(col, vec3(0.0)), vec3(uGamma));
        gl_FragColor = vec4(col, mainTex.a);
      }
    `,
    side: THREE.DoubleSide,
  });
}

export function createOfficialOutlineMaterial(THREE, vp, skinHead, skinBody) {
  return new THREE.ShaderMaterial({
    uniforms: {
      outlineColor: { value: new THREE.Vector3().fromArray(vp.outlineColor) },
      outlineWidth: { value: vp.outlineWidth ?? 0.03 },
      outlineColorIntensity: { value: vp.outlineColorIntensity ?? 0 },
    },
    vertexShader: skinHead + `
      uniform float outlineWidth;
      varying vec3 vViewNormal;
      varying vec3 vViewPosition;
      void main() {
        ${skinBody}
        float outlineScale = length(modelMatrix[0].xyz);
        transformed += normalize(objectNormal) * (outlineWidth / outlineScale);
        vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
        vViewPosition = mv.xyz;
        vViewNormal = normalize(normalMatrix * objectNormal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 outlineColor;
      uniform float outlineColorIntensity;
      varying vec3 vViewNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 L = normalize(vec3(0.55, 0.75, 0.5));
        float light = smoothstep(0.0, 1.0,
          clamp(dot(normalize(vViewNormal), L) * 2.6, 0.0, 1.0));
        vec3 col = outlineColor * mix(0.75, 1.0, light) * (1.0 - outlineColorIntensity);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
}
