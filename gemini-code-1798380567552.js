export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const member = url.searchParams.get("member") || "";
  const quarter = url.searchParams.get("quarter") || "";

  const filters = [{ property: "상태", select: { equals: "완독" } }];
  if (quarter) {
    filters.push({ property: "분기", formula: { string: { equals: quarter } } });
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
    return {
      id: page.id,
      title: p["책 제목"]?.title?.[0]?.plain_text || "제목 없음",
      member: p["읽은 사람"]?.select?.name || p["읽은 사람"]?.people?.[0]?.name || "",
      quarter: p["분기"]?.formula?.string || "",
      spineUrl: p["책등 이미지 URL"]?.url || "",
      color: p["책등 색상"]?.rich_text?.[0]?.plain_text || p["책등 색상"]?.select?.name || "#334155",
      pages: p["페이지 수"]?.number || 250,
    };
  }).filter((b) => (!member ? true : b.member === member));

  return new Response(JSON.stringify({ books }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300", // 5분 캐시
    },
  });
}