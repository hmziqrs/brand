declare module "opentype.js" {
  const opentype: {
    parse(buffer: ArrayBuffer): {
      getPath(
        text: string,
        x: number,
        y: number,
        size: number,
        options: { kerning: boolean; letterSpacing: number },
      ): {
        commands: readonly {
          type: string;
          x?: number;
          y?: number;
          x1?: number;
          y1?: number;
          x2?: number;
          y2?: number;
        }[];
        toPathData(decimalPlaces: number): string;
        getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
      };
    };
  };
  export default opentype;
}
