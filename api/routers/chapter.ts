import { Router, Request, Response } from "express";
const router = Router();
const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));

import cheerio from "cheerio";
import AxiosService from "../helpers/axiosService";
import type { ChapterDetail, ChapterImage } from "../types";

router.get("/", (_req: Request, res: Response) => {
  res.send({
    message: "chapter"
  });
});

router.get("/:slug", async (req: Request, res: Response) => {
  let slug = String(req.params.slug);
  try { slug = decodeURIComponent(slug); } catch { /* biarkan apa adanya */ }
  try {
    const response = await AxiosService(`/${slug.replace(/^\/+|\/+$/g, "")}/`);
    const $ = cheerio.load(response.data as string);
    const content = $("#article");
    let chapter_image: ChapterImage[] = [];
    const obj: ChapterDetail = {
      chapter_endpoint: slug.replace(/^\/+|\/+$/g, ""),
      chapter_name: slug.split('-').join(' ').trim(),
      title: '',
      chapter_pages: 0,
      chapter_image: []
    };

    obj.title = $('#Judul > header > p > a > b').text().trim()

    const getTitlePages = content.find(".dsk2")
    let foundTitle = $(getTitlePages).find("h1").text().replace("Komik ", "");
    if (foundTitle) {
      obj.title = foundTitle;
    }
    if (!obj.title) {
      obj.title = $("#Judul h1").first().text().trim() || $("title").text().replace(/\s*-\s*Komiku\s*$/, "").trim();
    }

    const getPages = $('#Baca_Komik > img')

    
    getPages.each((_i, el) => {
      const link = ($(el).attr("data-src") || $(el).attr("src") || "").replace('i0.wp.com/', '');
      // Lewati banner pembuka Komiku (asset/img/opening.webp) & gambar kosong
      if (!link || /komiku\.org\/asset\//.test(link) || link.startsWith("/")) return;
      chapter_image.push({
        chapter_image_link: link,
        image_number: chapter_image.length + 1,
      });
    });
    obj.chapter_image = chapter_image;
    obj.chapter_pages = chapter_image.length;
    res.json(obj);
  } catch (error) {
    console.log(error);
    res.send({
      status: false,
      message: errMsg(error),
      chapter_image: []
    });
  }
});

export default router;