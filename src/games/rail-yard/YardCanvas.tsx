import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Yard } from "./yard";
import { sky } from "./districts";

interface Props {
  slug: string;
  art: readonly string[];
  horizon: number;
  district: number;
  paint: (yard: Yard) => void;
  ready: (ready: boolean) => void;
}

export default function YardCanvas({ slug, art, horizon, district, paint, ready }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [yard, setYard] = useState<Yard>();
  const [failed, setFailed] = useState(false);
  const draw = useRef(paint);
  draw.current = paint;
  useEffect(() => {
    const target = canvas.current!;
    let stage: Yard;
    try {
      stage = new Yard(target);
    } catch {
      setFailed(true);
      return;
    }
    let mounted = true;
    const observer = new ResizeObserver(() => {
      stage.resize(target.clientWidth, target.clientHeight);
      draw.current(stage);
    });
    stage.load(slug, art).then(() => {
      if (!mounted) return;
      stage.resize(target.clientWidth, target.clientHeight);
      observer.observe(target);
      setYard(stage);
      ready(true);
    }).catch(() => { if (mounted) setFailed(true); });
    return () => {
      mounted = false;
      ready(false);
      observer.disconnect();
      stage.dispose();
    };
  }, [slug, art, ready]);
  useLayoutEffect(() => {
    if (yard) paint(yard);
  });
  return <>
    <img alt="" draggable={false} className="pointer-events-none absolute inset-x-0 top-0 w-full object-cover object-bottom"
      src={sky(district)} style={{ height: `${(horizon + .045) * 100}%` }} />
    <canvas className="pointer-events-none absolute inset-0 size-full" ref={canvas} />
    {!yard && <div className="absolute inset-0 z-10 grid place-items-center bg-foreground px-6 text-center text-sm" role="status">
      {failed ? "Couldn’t open the 3D scene. Check that WebGL 2 is enabled and reload." : "Opening the rail yard…"}
    </div>}
  </>;
}
