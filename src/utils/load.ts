import * as THREE from "three";
import {
  GLTF,
  GLTFLoader,
  DRACOLoader,
  FBXLoader,
  RGBELoader,
} from "three-stdlib";
import { DEFAULT_DRACO_DECODER_PATH } from "../consts";

export interface LoadVideoOptions extends HTMLMediaElement {
  unsuspend: "canplay" | "canplaythrough" | "loadstart" | "loadedmetadata";
  start: boolean;
}

// 加载视频贴图
const loadVideoTexture = (
  src: string,
  options: Partial<LoadVideoOptions> = {},
): Promise<THREE.VideoTexture> => {
  const {
    unsuspend = "loadedmetadata",
    crossOrigin = "Anonymous",
    loop = true,
    muted = true,
    start = true,
  } = options;

  return new Promise((resolve) => {
    const video = Object.assign(document.createElement("video"), {
      src,
      crossOrigin,
      loop,
      muted,
      ...options,
    });
    const texture = new THREE.VideoTexture(video);
    video.addEventListener(unsuspend, () => {
      if (start) {
        texture.image.play();
      }

      resolve(texture);
    });
  });
};

export interface LoadGLTFConfig {
  useDraco: boolean | string;
}

let dracoLoader: DRACOLoader | null = null;

// 加载GLTF模型
const loadGLTF = (
  path: string,
  config: Partial<LoadGLTFConfig> = {},
): Promise<GLTF | null> => {
  const { useDraco = true } = config;

  return new Promise((resolve) => {
    const loader = new GLTFLoader();

    if (useDraco) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath(
        typeof useDraco === "string" ? useDraco : DEFAULT_DRACO_DECODER_PATH,
      );
      loader.setDRACOLoader(dracoLoader);
    }

    loader.load(
      path,
      (file) => {
        resolve(file);
      },
      () => {},
      () => {
        resolve(null);
      },
    );
  });
};

// 加载FBX模型
const loadFBX = (path: string): Promise<THREE.Group | null> => {
  return new Promise((resolve) => {
    const loader = new FBXLoader();

    loader.load(
      path,
      (file) => {
        resolve(file);
      },
      () => {},
      () => {
        resolve(null);
      },
    );
  });
};

// 加载HDR
const loadHDR = (path: string): Promise<THREE.DataTexture | null> => {
  return new Promise((resolve) => {
    const loader = new RGBELoader();

    loader.load(
      path,
      (file) => {
        resolve(file);
      },
      () => {},
      () => {
        resolve(null);
      },
    );
  });
};

export interface LoadTextureOptions {
  onProgress?: (progress: number) => void;
}

const loadTextureWithProgress = (
  url: string,
  options: LoadTextureOptions = {},
): Promise<THREE.Texture> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("GET", url);
    xhr.responseType = "blob";

    xhr.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        options.onProgress?.(event.loaded / event.total);
      }
    };

    xhr.onload = async () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Failed to load texture: ${url}`));
        return;
      }

      const image = new Image();
      const objectUrl = URL.createObjectURL(xhr.response);

      try {
        image.src = objectUrl;
        await image.decode();

        const texture = new THREE.Texture(image);
        texture.needsUpdate = true;

        resolve(texture);
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    xhr.onerror = () => {
      reject(new Error(`Network error while loading texture: ${url}`));
    };

    xhr.onabort = () => {
      reject(new Error(`Texture loading aborted: ${url}`));
    };

    xhr.send();
  });
};

export {
  loadVideoTexture,
  loadGLTF,
  loadFBX,
  loadHDR,
  loadTextureWithProgress,
};
