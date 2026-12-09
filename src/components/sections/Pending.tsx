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

export const Tasks = () => (
  <Pending title="Tasks" what="Add, edit, complete and filter tasks. Arrives with the database in the next stage." />
);
export const Goals = () => (
  <Pending title="Goals" what="Set goals and track progress. Arrives with the database in the next stage." />
);
export const Calendar = () => (
  <Pending title="Calendar" what="Day and week views, and events you add by message from your phone. Arrives after tasks and goals." />
);
export const AlarmCentre = () => (
  <Pending title="Alarm Centre" what="Create alarms, set repeat days and snooze, and send them to the iPad Clock app through Shortcuts. Arrives after the calendar." />
);
