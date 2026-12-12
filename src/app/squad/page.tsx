"use client";
import { useState } from "react";
import { Pills } from "@/components/ui/primitives";
import { LockerCard } from "@/components/squad/LockerCard";
import { DuoTrio } from "@/components/squad/DuoTrio";
import { ProTwins } from "@/components/squad/ProTwins";
import { FncsDraft } from "@/components/squad/FncsDraft";

type Tab = "locker" | "duo" | "twins" | "draft";

export default function SquadPage() {
  const [tab, setTab] = useState<Tab>("locker");
  return (
    <div className="space-y-4">
      <h1 className="hud-title text-2xl text-white">Squad</h1>
      <Pills value={tab} onChange={setTab} options={[{ value: "locker", label: "Locker & Card" }, { value: "duo", label: "Duos / Trios" }, { value: "twins", label: "Pro Twins" }, { value: "draft", label: "FNCS Draft" }]} />
      {tab === "locker" && <LockerCard />}
      {tab === "duo" && <DuoTrio />}
      {tab === "twins" && <ProTwins />}
      {tab === "draft" && <FncsDraft />}
    </div>
  );
}
