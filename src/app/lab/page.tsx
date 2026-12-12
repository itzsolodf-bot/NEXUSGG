"use client";
import { useState } from "react";
import { Pills } from "@/components/ui/primitives";
import { DropFarm } from "@/components/lab/DropFarm";
import { FightingIceberg } from "@/components/lab/FightingIceberg";
import { ScrimLadders } from "@/components/lab/ScrimLadders";
import { PcBinds } from "@/components/lab/PcBinds";

type Tab = "drop" | "iceberg" | "scrims" | "pc";

export default function LabPage() {
  const [tab, setTab] = useState<Tab>("drop");
  return (
    <div className="space-y-4">
      <h1 className="hud-title text-2xl text-white">Lab</h1>
      <Pills value={tab} onChange={setTab} options={[{ value: "drop", label: "Drop & Farm" }, { value: "iceberg", label: "Fighting Iceberg" }, { value: "scrims", label: "Scrim Ladders" }, { value: "pc", label: "PC & Binds" }]} />
      {tab === "drop" && <DropFarm />}
      {tab === "iceberg" && <FightingIceberg />}
      {tab === "scrims" && <ScrimLadders />}
      {tab === "pc" && <PcBinds />}
    </div>
  );
}
