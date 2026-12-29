import { Stack } from "expo-router";
import { createContext, useContext, useMemo, useState, type PropsWithChildren } from "react";

import type { SetupBusinessInput } from "@/store/types";

interface SetupDraft {
  business: SetupBusinessInput;
  setBusiness: (input: SetupBusinessInput) => void;
  plan: "trial" | "free";
  setPlan: (plan: "trial" | "free") => void;
}

const EMPTY_BUSINESS: SetupBusinessInput = {
  name: "",
  address: "",
  city: "",
  postalCode: "",
  whatsapp: "",
  email: "",
  logoUri: undefined,
};

const SetupContext = createContext<SetupDraft | null>(null);

export function useSetupDraft() {
  const ctx = useContext(SetupContext);
  if (!ctx) throw new Error("useSetupDraft harus dipakai di dalam SetupLayout");
  return ctx;
}

export default function SetupLayout() {
  const [business, setBusiness] = useState<SetupBusinessInput>(EMPTY_BUSINESS);
  const [plan, setPlan] = useState<"trial" | "free">("trial");

  const value = useMemo(
    () => ({ business, setBusiness, plan, setPlan }),
    [business, plan],
  );

  return (
    <SetupContext.Provider value={value}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          contentStyle: { backgroundColor: "#FAF7F2" },
        }}
      />
    </SetupContext.Provider>
  );
}
