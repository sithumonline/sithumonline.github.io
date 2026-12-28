import React, { useEffect, useRef, useState } from "react";

/**
 * A live three.js scene. `load` imports a module whose default export mounts it into an element.
 * `fallback` shows until the scene is up, and stays if the browser has no WebGL.
 */
export default function Stage({ load, playing, className, fallback = null }) {
  const host = useRef(null);
  const [view, setView] = useState(null);

  useEffect(() => {
    let mounted;
    let gone = false;
    load()
      .then(async ({ default: mount }) => {
        if (gone) return;
        mounted = await mount(host.current);
        if (gone) mounted.dispose();
        else setView(mounted);
      })
      .catch((error) => console.warn("3D scene unavailable:", error));
    return () => {
      gone = true;
      mounted?.dispose();
      setView(null);
    };
  }, [load]);

  useEffect(() => {
    view?.play(playing);
  }, [view, playing]);

  return (
    <>
      {!view && fallback}
      <div ref={host} className={className} aria-hidden="true" />
    </>
  );
}
