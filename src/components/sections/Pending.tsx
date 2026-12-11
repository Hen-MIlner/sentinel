import { EmptyState, Panel } from "@/components/ui/Panel";

function Pending({ title, what }: { title: string; what: string }) {
  return (
    <div className="mx-auto max-w-2xl p-4">
      <Panel title={title}>
        <EmptyState title={`${title} is not built yet`} detail={what} />
      </Panel>
    </div>
  );
}

export const AlarmCentre = () => (
  <Pending title="Alarm Centre" what="Create alarms, set repeat days and snooze, and send them to the iPad Clock app through Shortcuts. Arrives after the calendar." />
);
