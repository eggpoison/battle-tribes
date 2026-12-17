// @Cleanup: These are here instead of in the actual Ballista file as that causes a circular dependency. Investigate

export const BALLISTA_GEAR_X = -12;
export const BALLISTA_GEAR_Y = 30;

export const BALLISTA_AMMO_BOX_OFFSET_X = 35;
export const BALLISTA_AMMO_BOX_OFFSET_Y = -20;

export async function loadImage(src: string): Promise<HTMLImageElement> {
   return new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      img.onerror = () => reject("Image failed to load: " + src);
      img.src = src;
   });
}

export function imageIsLoaded(image: HTMLImageElement): Promise<boolean> {
   return new Promise(resolve => {
      image.addEventListener("load", () => {
         resolve(true);
      });
   });
}

export function preventDefault(e: Event): void {
   e.preventDefault();
}