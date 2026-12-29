import { Button } from "@/components/ui/button";
import { Orb } from "@/components/brand/Orb";
import CreateDialog from "../_components/CreateDialog";

export default function Empty() {
  return (
    <div className="flex flex-col items-center rounded-[32px] border-2 border-dashed border-border bg-card/60 px-6 py-14 text-center">
      <Orb size={64} state="listening" halo="sky" />
      <h3 className="font-display -mt-2 text-2xl">No interviews yet</h3>
      <p className="mt-2 max-w-sm text-[15px] text-muted-foreground">
        Upload your resume and we’ll plan your first mock interview. Rounds run 15, 30 or 60 minutes.
      </p>
      <div className="mt-6">
        <CreateDialog trigger={<Button variant="coral">Create your first interview →</Button>} />
      </div>
    </div>
  );
}
