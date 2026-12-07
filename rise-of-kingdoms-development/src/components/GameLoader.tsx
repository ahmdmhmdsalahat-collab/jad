"use client";
import dynamic from "next/dynamic";

const GameApp = dynamic(() => import("./GameApp"), {
  ssr: false,
  loading: () => (
    <div className="grid h-dvh w-screen place-items-center bg-slate-900 text-2xl font-bold text-amber-200">👑 Rise of Kingdoms …</div>
  ),
});

export default function GameLoader() {
  return <GameApp />;
}
