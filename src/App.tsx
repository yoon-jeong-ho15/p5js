import "./App.css";
import P5Canvas from "./components/p5canvas";
import { sketches, sketchNames } from "./components/sketch";
import { useEffect, useState } from "react";

const DEFAULT_SKETCH = "initials";

// URL hash(#이름)가 등록된 스케치일 때만 사용하고, 아니면 기본값으로
function readHash(): string {
  const name = decodeURIComponent(window.location.hash.slice(1));
  return Object.hasOwn(sketches, name) ? name : DEFAULT_SKETCH;
}

function App() {
  const [currentSketch, setCurrentSketch] = useState(readHash);

  useEffect(() => {
    const onHashChange = () => setCurrentSketch(readHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return (
    <>
      <nav aria-label="스케치 목록">
        <ul>
          {sketchNames.map((name) => (
            <li key={name}>
              <a
                href={`#${encodeURIComponent(name)}`}
                aria-current={name === currentSketch ? "page" : undefined}>
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <P5Canvas
        key={currentSketch}
        title={currentSketch}
        load={sketches[currentSketch]}
      />
    </>
  );
}

export default App;
