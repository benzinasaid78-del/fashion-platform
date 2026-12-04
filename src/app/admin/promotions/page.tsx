import { DataTable, Panel, Title } from "@/components/admin/ui";
import { DEMO_STORE_ID, getPromotions } from "@/lib/repository";
import { date } from "@/lib/utils";

export default async function PromotionsPage() {
  const promotions = await getPromotions(DEMO_STORE_ID);
  return (
    <>
      <Title>Promotions</Title>
      <Panel>
        <DataTable
          head={["Name", "Discount", "Applies to", "Starts", "Ends"]}
          rows={promotions.map((p) => ({ key: p.id, cells: [p.name, `${p.percent}%`, p.scope, date(p.startsOn), date(p.endsOn)] }))}
        />
      </Panel>
    </>
  );
}
