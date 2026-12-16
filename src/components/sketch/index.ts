import type p5 from "p5";

export type Sketch = (p: p5) => void;
export type SketchLoader = () => Promise<Sketch>;

// 이 폴더에 .ts 파일을 추가하면 자동으로 등록됩니다. 이름 = 파일명.
// 각 스케치는 선택될 때 처음 로드되는 별도 청크가 됩니다.
const modules = import.meta.glob<Sketch>(["./*.ts", "!./index.ts"], {
    import: "default",
});

export const sketches: Record<string, SketchLoader> = Object.fromEntries(
    Object.entries(modules).map(([path, load]) => [
        path.slice("./".length, -".ts".length),
        load,
    ]),
);

export const sketchNames = Object.keys(sketches);
