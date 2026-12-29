export const REPORT_STEPS = [
  { key: "SIGNALE", label: "Signalé" },
  { key: "CANDIDATURE", label: "Candidature reçue" },
  { key: "APPROUVE", label: "Travaux approuvés" },
  { key: "TERMINE", label: "Terminé" },
] as const

export type ReportStage = (typeof REPORT_STEPS)[number]["key"]

export default function ReportProgress({ stage }: { stage: ReportStage }) {
  const reached = REPORT_STEPS.findIndex((step) => step.key === stage)
  return (
    <ol className="mt-3 grid grid-cols-4 gap-1" aria-label={`Étape : ${REPORT_STEPS[reached].label}`}>
      {REPORT_STEPS.map((step, index) => (
        <li key={step.key} aria-current={index === reached ? "step" : undefined}>
          <span className={`block h-1.5 rounded-full ${index <= reached ? "bg-success" : "bg-muted"}`} />
          <span className={`mt-1 block text-[11px] leading-tight ${index === reached ? "font-bold" : "text-muted-foreground"}`}>
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  )
}

export function stageLabel(stage: ReportStage) {
  return REPORT_STEPS.find((step) => step.key === stage)!.label
}
