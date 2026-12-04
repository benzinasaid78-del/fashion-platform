import { Panel, Title } from "@/components/admin/ui";
import { DEMO_STORE_ID, getStore } from "@/lib/repository";

export default async function SettingsPage() {
  const store = await getStore(DEMO_STORE_ID);
  if (!store) return null;
  const groups: [string, [string, string][]][] = [
    ["Store", [["Name", store.name], ["Web address", `/s/${store.slug}`], ["Currency", store.currency], ["Tagline", store.tagline]]],
    ["Contact", [["Email", store.email], ["Phone", store.phone], ["Address", store.address], ["Instagram", store.social.instagram || "Not set"]]],
    ["Homepage", [["Banner title", store.hero.title], ["Banner text", store.hero.text], ["Promotion", store.promo.title], ["Featured categories", store.featuredCategorySlugs.join(", ")]]],
    ["Brand colors", Object.entries(store.colors)],
  ];
  return (
    <>
      <Title>Settings</Title>
      <div className="grid gap-3 md:grid-cols-2">
        {groups.map(([title, fields]) => (
          <Panel key={title} title={title}>
            {fields.map(([label, value]) => (
              <p key={label} className="flex justify-between gap-4 border-b border-line py-2 text-sm"><span className="capitalize text-muted">{label}</span><span className="text-right">{value}</span></p>
            ))}
          </Panel>
        ))}
      </div>
    </>
  );
}
