import { Router, type IRouter } from "express";
import healthRouter from "./health";
import blogRouter from "./blog.js";
import { createCatalogRouter } from "./catalog";
import sitemapRouter from "./sitemap.js";
import { catalogRepo } from "../lib/catalog-instance";
import { createAdsRouter } from "./ads";
import { adsRepo } from "../lib/ads-instance";
import { createEnquiriesRouter } from "./enquiries";
import { createPgEnquiryRepo } from "../lib/enquiry-repo";
import { pool } from "@workspace/db";

const router: IRouter = Router();

router.use(healthRouter);
router.use(blogRouter);
router.use(createCatalogRouter(catalogRepo));
router.use(createAdsRouter(adsRepo));
router.use(createEnquiriesRouter(createPgEnquiryRepo(pool)));
router.use(sitemapRouter);

export default router;
