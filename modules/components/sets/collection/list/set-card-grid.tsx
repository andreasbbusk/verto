"use client";

import type { FlashcardSet } from "@/modules/types/types";
import { SetCardEditable } from "../card/set-card";

interface SetCardGridProps {
  sets: FlashcardSet[];
  onEdit: (set: FlashcardSet) => void;
  onDelete: (set: FlashcardSet) => void;
}

export function SetCardGrid({ sets, onEdit, onDelete }: SetCardGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {sets.map((set) => (
        <SetCardEditable
          key={set.id}
          set={set}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

export type { SetCardGridProps };
  
