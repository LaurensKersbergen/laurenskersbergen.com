"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { ProjectScene, scenes } from "@/components/scenes";
import { miroStills } from "@/components/scenes/miro";

/** A scene alone in the page's media frame, as a still, for checking it by eye, below
    the site header. Development only. */
export default function StageCapturePage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = use(params);
  if (process.env.NODE_ENV === "production") notFound();
  const still = miroStills[name];
  if (!still && !(name in scenes)) notFound();
  return (
    <div className="shell media-col" style={{ paddingTop: 96 }}>
      <figure className="media-frame" data-ss-fill data-reveal data-in>
        {still ? still() : <ProjectScene name={name} still />}
      </figure>
    </div>
  );
}
