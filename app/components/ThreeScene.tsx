"use client";

// @ts-expect-error: THREE is not directly typed
import * as THREE from "three";
import { useEffect, useRef } from "react";
import { LightningStrike } from "./utils/LightningStrike";

// @ts-expect-error: THREE is not directly typed
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
// @ts-expect-error: THREE is not directly typed
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
// @ts-expect-error: THREE is not directly typed
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export default function ThreeScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current!;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x808080);

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5); // Soft white light
    scene.add(ambientLight);

    // Add directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8); // White light, moderate intensity
    directionalLight.position.set(5, 10, 7); // Position the light
    directionalLight.castShadow = true; // Enable shadows
    scene.add(directionalLight);

    // Configure shadow properties for better quality
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.camera.left = -10;
    directionalLight.shadow.camera.right = 10;
    directionalLight.shadow.camera.top = 10;
    directionalLight.shadow.camera.bottom = -10;

    

    const camera = new THREE.PerspectiveCamera(
      75,
      mount.clientWidth / mount.clientHeight, // Adjusted aspect ratio to fit container
      0.1,
      1000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight); // Adjusted renderer size to fit container
    mount.appendChild(renderer.domElement);

    // Enable shadows in the renderer
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Softer shadows

    // Post-processing for bloom effect
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(mount.clientWidth, mount.clientHeight),
      1.5, // strength
      0.4, // radius
      0.85 // threshold
    );
    composer.addPass(bloomPass);

    // Handle window resize
    const handleResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };

    // window.addEventListener('resize', handleResize);

    // Water simulation
    const waterGeometry = new THREE.PlaneGeometry(100, 100, 128, 128);
    const waterMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        waterColor: { value: new THREE.Color(0x0077be) },
        waveFrequency: { value: 0.05 },
        waveAmplitude: { value: 0.5 },
      },
      vertexShader: `
        uniform float time;
        uniform float waveFrequency;
        uniform float waveAmplitude;
        varying vec3 vNormal;
        varying vec3 vPosition;

        void main() {
          vNormal = normal;
          vPosition = position;
          vec3 newPosition = position;
          newPosition.z += sin(position.x * waveFrequency + time) * waveAmplitude;
          newPosition.z += cos(position.y * waveFrequency + time) * waveAmplitude;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 waterColor;
        varying vec3 vNormal;
        varying vec3 vPosition;

        void main() {
          vec3 light = normalize(vec3(0.5, 1.0, -0.5));
          float diffuse = max(dot(vNormal, light), 0.0);
          vec3 color = waterColor * (0.6 + diffuse * 0.4);
          gl_FragColor = vec4(color, 0.8);
        }
      `,
      transparent: true,
    });
    const water = new THREE.Mesh(waterGeometry, waterMaterial);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -10; 
    water.receiveShadow = true; // Water receives shadows
    scene.add(water);

    // Texture Loader
    const textureLoader = new THREE.TextureLoader();

    // Load textures for house
    const wallAlbedoTexture = textureLoader.load('/textures/wall_albedo.jpg');
    const wallNormalTexture = textureLoader.load('/textures/wall_normal.jpg');
    const roofAlbedoTexture = textureLoader.load('/textures/roof_albedo.jpg');
    const roofNormalTexture = textureLoader.load('/textures/roof_normal.jpg');
    const doorAlbedoTexture = textureLoader.load('/textures/door_albedo.jpg');
    const windowAlbedoTexture = textureLoader.load('/textures/window_albedo.jpg');
    const chimneyAlbedoTexture = textureLoader.load('/textures/chimney_albedo.jpg');

    // Clouds
    
    const cloudParticles: (THREE.Mesh & { direction: number })[] = [];
    const cloudGeometry = new THREE.SphereGeometry(1, 10, 10);
  
    for (let i = 0; i < 2000; i++) { // Tăng số lượng mây lên 500
      const isDarkCloud = Math.random() > 0.7; // 30% mây tối, 70% mây trắng
      const cloudMaterial = new THREE.MeshBasicMaterial({
        color: isDarkCloud ? 0x666666 : 0xeeeeee, // Màu mây tối và trắng nhẹ hơn
        transparent: true,
        opacity: isDarkCloud ? 0.9 : 0.8 // Tăng độ mờ đục
      });
      const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial) as THREE.Mesh & { direction: number };
      cloud.direction = Math.random() > 0.5 ? 1 : -1; // 1 for right to left, -1 for left to right
      let xPos = Math.random() * 150 - 75; // Mở rộng phạm vi X
      if (Math.random() > 0.3) xPos = Math.random() * 60 - 30; // Điều chỉnh phân bố X
      cloud.position.set(
        xPos,
        Math.random() * 10 + 5, // Hạ thấp vị trí Y và giảm phạm vi
        Math.random() * 150 - 75 // Mở rộng phạm vi Z để phủ kín bầu trời
      );
      cloud.scale.set(Math.random() * 3 + 1, Math.random() * 3 + 1, Math.random() * 3 + 1); // Giảm kích thước mây
      scene.add(cloud);
      cloudParticles.push(cloud);
    }

    // Thêm hiệu ứng mưa
    const rainParticles: THREE.Mesh[] = [];
    const raindropGeometry = new THREE.PlaneGeometry(0.05, 0.5);
    const raindropMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3
    });
  
    for (let i = 0; i < 2000; i++) {
      const raindrop = new THREE.Mesh(raindropGeometry, raindropMaterial);
      raindrop.position.set(
        Math.random() * 80 - 40,
        Math.random() * 30 + 10,
        Math.random() * 80 - 40
      );
      raindrop.lookAt(camera.position);
      scene.add(raindrop);
      rainParticles.push(raindrop);
    }

    // Houses
    const createHouse = (x: number, y: number, z: number, color: THREE.ColorRepresentation) => {
      const houseGroup = new THREE.Group();

      // Base (Cube)
      const baseGeometry = new THREE.BoxGeometry(3, 3, 3);
      const baseMaterial = new THREE.MeshStandardMaterial({
        map: wallAlbedoTexture,
        normalMap: wallNormalTexture,
        roughness: 0.7,
        metalness: 0.1,
      });
      const base = new THREE.Mesh(baseGeometry, baseMaterial);
      base.position.y = 1.5; // Center the base on y-axis
      base.castShadow = true;
      base.receiveShadow = true;
      houseGroup.add(base);

      // Roof (Pyramid - more realistic than cone for a simple house)
      const roofGeometry = new THREE.ConeGeometry(2.5, 2, 4); // Still using ConeGeometry, but can be thought of as a pyramid with 4 segments
      const roofMaterial = new THREE.MeshStandardMaterial({
        map: roofAlbedoTexture,
        normalMap: roofNormalTexture,
        roughness: 0.6,
        metalness: 0.05,
      }); // Brown roof
      const roof = new THREE.Mesh(roofGeometry, roofMaterial);
      roof.position.y = 2.5 + 0.5; // Position above the base
      roof.castShadow = true;
      roof.receiveShadow = true;
      houseGroup.add(roof);

      // Door
      const doorGeometry = new THREE.BoxGeometry(0.8, 1.5, 0.1);
      const doorMaterial = new THREE.MeshStandardMaterial({
        map: doorAlbedoTexture,
        roughness: 0.8,
        metalness: 0.0,
      }); // Sienna brown door
      const door = new THREE.Mesh(doorGeometry, doorMaterial);
      door.position.set(0, 0.75, 1.51); // Position in front of the base
      door.castShadow = true;
      door.receiveShadow = true;
      houseGroup.add(door);

      // Window 1
      const windowGeometry = new THREE.BoxGeometry(1, 1, 0.1);
      const windowMaterial = new THREE.MeshStandardMaterial({
        map: windowAlbedoTexture,
        roughness: 0.1,
        metalness: 0.5,
        transparent: true,
        opacity: 0.8,
      }); // Sky blue glass
      const window1 = new THREE.Mesh(windowGeometry, windowMaterial);
      window1.position.set(-1, 1.5, 1.51); // Position on the side of the door
      window1.castShadow = true;
      window1.receiveShadow = true;
      houseGroup.add(window1);

      // Window 2
      const window2 = new THREE.Mesh(windowGeometry, windowMaterial);
      window2.position.set(1, 1.5, 1.51); // Position on the other side of the door
      window2.castShadow = true;
      window2.receiveShadow = true;
      houseGroup.add(window2);

      // Chimney
      const chimneyGeometry = new THREE.BoxGeometry(0.5, 1.5, 0.5);
      const chimneyMaterial = new THREE.MeshStandardMaterial({
        map: chimneyAlbedoTexture,
        roughness: 0.7,
        metalness: 0.1,
      }); // Dim gray chimney
      const chimney = new THREE.Mesh(chimneyGeometry, chimneyMaterial);
      chimney.position.set(1.5, 3.25, -1.5);
      chimney.castShadow = true;
      chimney.receiveShadow = true;
      houseGroup.add(chimney);

      houseGroup.position.set(x, y, z);
      return houseGroup;
    };

    // Function to create a tree
    const createTree = (x: number, y: number, z: number) => {
      const treeGroup = new THREE.Group();

      // Trunk (Cylinder)
      const trunkGeometry = new THREE.CylinderGeometry(0.5, 0.5, 3, 8);
      const trunkMaterial = new THREE.MeshPhongMaterial({ color: 0x5C4033 }); // Darker Brown
      const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
      trunk.position.y = 1.5; // Half of trunk height
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      treeGroup.add(trunk);

      // Leaves (Sphere)
      const leavesGeometry = new THREE.SphereGeometry(2, 16, 16);
      const leavesMaterial = new THREE.MeshStandardMaterial({ color: 0x2E8B57, roughness: 0.8, metalness: 0.0 }); // Sea Green
      const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
      leaves.position.y = 4; // Above the trunk
      leaves.castShadow = true;
      leaves.receiveShadow = true;
      treeGroup.add(leaves);

      treeGroup.position.set(x, y, z);
      return treeGroup;
    };

    // Function to create a mountain
    const createMountain = (x: number, y: number, z: number, scale: number) => {
      const mountainGroup = new THREE.Group();

      const mountainGeometry = new THREE.ConeGeometry(scale * 7, scale * 10, 32); // Base radius, height, segments
      const mountainMaterial = new THREE.MeshStandardMaterial({
        color: 0x8B4513, // SaddleBrown for mountains
        roughness: 0.9, // Tăng độ nhám để trông giống đá hơn
        metalness: 0.05, // Giảm độ kim loại
      });
      const mountain = new THREE.Mesh(mountainGeometry, mountainMaterial);
      mountain.position.y = y + (scale * 10) / 2; // Position based on height
      mountain.castShadow = true;
      mountain.receiveShadow = true;
      mountainGroup.add(mountain);

      mountainGroup.position.set(x, y, z);
      return mountainGroup;
    };

    const houseColors = [
      0x8B4513, // SaddleBrown
      0xA0522D, // Sienna
      0xD2B48C, // Tan
      0xF5DEB3, // Wheat
      0xBC8F8F, // RosyBrown
      0xCD853F, // Peru
      0xF4A460, // SandyBrown
      0xDAA520, // Goldenrod
      0xB0C4DE, // LightSteelBlue
      0x87CEEB, // SkyBlue
      0xADD8E6, // LightBlue
      0x98FB98, // PaleGreen
      0x3CB371, // MediumSeaGreen
      0x6B8E23, // OliveDrab
      0x556B2F, // DarkOliveGreen
      0x708090, // SlateGray
      0x778899, // LightSlateGray
      0x696969, // DimGray
    ];

    for (let i = 0; i < 50; i++) { // Create 50 houses
      const randomColor = houseColors[Math.floor(Math.random() * houseColors.length)];
      const houseX = Math.random() * 80 - 40; // Random X position
      const houseZ = Math.random() * 80 - 40; // Random Z position
      const houseY = -13 + Math.random() * 2; // Random Y position to simulate varying flood levels
      const house = createHouse(
        houseX, // x position
        houseY, // y position (at flood level)
        houseZ, // z position
        randomColor
      );
      scene.add(house);
    }

    // Add trees
    for (let i = 0; i < 30; i++) { // Create 30 trees
      const treeX = Math.random() * 80 - 40; // Random X position
      const treeZ = Math.random() * 80 - 40; // Random Z position
      const treeY = -13 + Math.random() * 2; // Random Y position to simulate varying flood levels
      const tree = createTree(
        treeX, // x position
        treeY, // y position (at flood level)
        treeZ  // z position
      );
      scene.add(tree);
    }

    // Add a large mountain
    for (let i = 0; i < 10; i++) { // Create 10 mountains
      const mountainX = Math.random() * 200 - 100; // Random X position for diverse mountains
      const mountainZ = Math.random() * 50 - 250; // Random Z position (further back and varied depth)
      const mountainY = -50; // Position at water level
      const mountainScale = Math.random() * 10 + 5; // Random scale (5-15x) for diverse mountains
      const mountain = createMountain(
        mountainX,
        mountainY,
        mountainZ,
        mountainScale
      );
      scene.add(mountain);
    }
  
    camera.position.z = 5;
    camera.position.y = 2;
    camera.lookAt(0, 50, -225);

    // Lightning setup
    const lightning = new THREE.PointLight(0xffffff, 0, 100); // Color, intensity, distance
    scene.add(lightning);

    const lightningMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF, // White color for lightning
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });

    const lightningStrike = new LightningStrike({
      sourceOffset: new THREE.Vector3(1000, 1000, 1000),
      destOffset: new THREE.Vector3(1000, 1000, 1000),
      roughness: 0.8, // Slightly less rough
      straightness: 0.6, // Slightly less straight
      ramification: 7, // More ramifications
      recursionProbability: 0.7, // Higher probability of recursion
      maxIterations: 10, // More iterations for finer detail
      maxSubrayRecursion: 4, // Deeper recursion

      // isStatic: true, // Set to true if the lightning doesn't change over time
    });
    const lightningMesh = new THREE.Mesh(lightningStrike, lightningMaterial);
    scene.add(lightningMesh);

    let lightningTimer = 0;
    const lightningInterval = 1000; // milliseconds
    const lightningDuration = 200; // milliseconds

    let floodLevel = -12; // Initial flood level (bottom third of the screen)
    const maxFloodLevel = -2; // Maximum flood level (stops rising at this point)
    const floodSpeed = 0.005; // Speed at which water rises

    const animate = () => {
      waterMaterial.uniforms.time.value += 0.05; // Animate water waves

      cloudParticles.forEach(cloud => {
        cloud.position.x += 0.01 * cloud.direction;
        if (cloud.direction === 1 && cloud.position.x > 75) {
          cloud.position.x = -75;
        } else if (cloud.direction === -1 && cloud.position.x < -75) {
          cloud.position.x = 75;
        }
      });

      // Hoạt hình mưa rơi
      rainParticles.forEach(raindrop => {
        raindrop.position.y -= 0.3; // Tăng tốc độ rơi của mưa
        if (raindrop.position.y < floodLevel - 2) {
          raindrop.position.y = Math.random() * 30 + 10;
          raindrop.position.x = Math.random() * 80 - 40;
          raindrop.position.z = Math.random() * 80 - 40;
        }
      });

      // Lightning animation
      lightningTimer += 16; // Assuming 60fps, roughly 16ms per frame
      if (lightningTimer > lightningInterval) {
        const randomCloud = cloudParticles[Math.floor(Math.random() * cloudParticles.length)];
        const sourceOffset = new THREE.Vector3(
          randomCloud.position.x + (Math.random() * 10 - 5),
          randomCloud.position.y + (Math.random() * 5 + 5),
          randomCloud.position.z + (Math.random() * 10 - 5)
        );
        const destOffset = new THREE.Vector3(
          Math.random() * 80 - 40,
          floodLevel + Math.random() * 5,
          Math.random() * 80 - 40
        );

        lightningStrike.rayParameters.sourceOffset.copy(sourceOffset);
        lightningStrike.rayParameters.destOffset.copy(destOffset);

        const currentTime = performance.now() / 1000;
        lightningStrike.rayParameters.birthTime = currentTime;
        lightningStrike.rayParameters.deathTime = currentTime + lightningDuration / 1000;

        lightningStrike.update(lightningStrike.rayParameters.birthTime);
        lightningMesh.visible = true;
        lightning.intensity = 5; // Turn on point light for general illumination

        setTimeout(() => {
          lightningMesh.visible = false;
          lightning.intensity = 0; // Turn off point light
        }, lightningDuration);
        lightningTimer = 0; // Reset timer
      }

      lightningStrike.update(performance.now() / 1000); // Update lightning strike geometry

      // Increase flood level over time
      if (floodLevel < maxFloodLevel) {
        floodLevel += floodSpeed;
        water.position.y = floodLevel;
      }

      composer.render();
      requestAnimationFrame(animate);
    };

    animate();

    return () => {
      mount.removeChild(renderer.domElement);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{ width: "100%", height: "100vh", background: "lightblue" }}
    />
  );
}
