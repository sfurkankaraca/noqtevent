import { Fragment } from "react";

/** Metni kelime kelime maskeden çıkarır. `from`, önceki satırdan devam eden sıra. */
export default function Words({ children, from = 0 }: { children: string; from?: number }) {
  return children.split(" ").map((w, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="vt-word" style={{ "--i": from + i } as React.CSSProperties}><span>{w}</span></span>
    </Fragment>
  ));
}
