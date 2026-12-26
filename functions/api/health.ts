export const onRequestGet: PagesFunction = async () => {
  return Response.json({
    ok: true,
    app: "Meu Financeiro Pessoal",
    version: "3.0.0",
    platform: "Cloudflare Pages"
  });
};
