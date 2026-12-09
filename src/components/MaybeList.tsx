const IDEAS: { name: string; url?: string; description?: string }[] = [
  {
    name: "vCard generator",
    url: "https://linke.ro/tools/vcard-generator",
  },
  {
    name: "Link-in-bio checklist (or apply the checklist idea to something else)",
    url: "https://linke.ro/tools/link-in-bio-checklist",
  },
  {
    name: "Pricing table generator (fill in plans, get HTML code)",
    url: "https://linke.ro/tools/pricing-table-generator",
  },
  {
    name: "Image compressor & resizer",
    description: "Drop a JPG, PNG, or WebP and get a smaller file while keeping as much quality as possible. Aim for an upload-size limit, choose a square (1:1), landscape (16:9), or portrait (4:5), or enter an exact width and height. Preview cropping or padding without stretching—useful for profile photos and oddly shaped logo spaces such as GoHighLevel.",
  },
];

export function MaybeList() {
  return (
    <section className="neu-extruded rounded-3xl p-6 sm:p-8 ">
      <h2 className="font-display text-xl font-bold text-[#3D4852]">Maybe list</h2>
      <p className="mt-1 text-sm text-[#6B7280]">
        Tool ideas you're still deciding on.
      </p>
      <ul className="mt-4 space-y-2">
        {IDEAS.map((i) => (
          <li key={i.name} className="neu-inset-sm rounded-2xl px-4 py-3 text-sm">
            <span className="font-semibold text-[#3D4852]">{i.name}</span>{" "}
            {i.url && <a
              href={i.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#6C63FF] hover:underline break-all"
            >
              {i.url}
            </a>}
            {i.description && <p className="mt-2 leading-relaxed text-[#6B7280]">{i.description}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
