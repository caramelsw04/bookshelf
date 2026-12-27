export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const member = url.searchParams.get("member") || "";
  const quarter = url.searchParams.get("quarter") || "";

  const filters = [{ property: "상태", select: { equals: "완독" } }];
  if (quarter) {
    // formula -> select로 변경
    filters.push({ property: "분기", select: { equals: quarter } });
  }

  const res = await fetch(
    `https://api.notion.com/v1/databases/${env.NOTION_DATABASE_ID}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.NOTION_TOKEN}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filter: { and: filters },
        page_size: 100,
      }),
    }
  );

  const data = await res.json();

  const books = (data.results || []).map((page) => {
    const p = page.properties;

    const fileProp = p["책등 이미지"]?.files?.[0];
    const spineUrl =
      fileProp?.type === "file"
        ? fileProp.file?.url
        : fileProp?.external?.url || "";

    return {
      id: page.id,
      title: p["책 제목"]?.title?.[0]?.plain_text || "제목 없음",
      member: p["읽은 사람"]?.select?.name || p["읽은 사람"]?.people?.[0]?.name || "",
      // formula.string -> select.name으로 변경
      quarter: p["분기"]?.select?.name || "",
      spineUrl,
      color: "#334155",
      pages: p["페이지 수"]?.number || 250,
    };
  }).filter((b) => (!member ? true : b.member === member));

  return new Response(JSON.stringify({ books }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=60",
    },
  });
}
