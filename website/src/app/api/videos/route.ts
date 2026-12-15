import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const FALLBACK_VIDEOS = [
  {
    id: "vid-1",
    title: "Inside THE VEGGIES: Triple-Sorted Farm-to-Kitchen Quality",
    description:
      "See how our Hyderabad hub hand-sorts, grades, and packs fresh vegetables before 6 AM morning dispatch.",
    category: "Sorting & Quality",
    duration: "03:20",
    thumbnailUrl: "https://veggies-five.vercel.app/images/hero-1.jpg",
    videoUrl: "https://veggies-five.vercel.app/home",
    featured: true,
  },
  {
    id: "vid-2",
    title: "Morning Harvest: Leafy Greens & Root Vegetables",
    description:
      "Direct sourcing from partner farms around Telangana for crisp, pesticide-checked daily greens.",
    category: "Farm Tour",
    duration: "02:45",
    thumbnailUrl: "https://veggies-five.vercel.app/images/hero-2.jpg",
    videoUrl: "https://veggies-five.vercel.app/home",
    featured: false,
  },
  {
    id: "vid-3",
    title: "B2B HoReCa Bulk Crate Dispatch & Cold Chain",
    description:
      "How restaurants, hotels, and caterers receive weighted crates with zero-wastage sorting.",
    category: "B2B Logistics",
    duration: "04:10",
    thumbnailUrl: "https://veggies-five.vercel.app/images/hero-3.jpg",
    videoUrl: "https://veggies-five.vercel.app/b2b",
    featured: false,
  },
];

export async function GET() {
  try {
    const videos = await prisma.video.findMany({
      where: { isActive: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({
      videos: videos.length > 0 ? videos : FALLBACK_VIDEOS,
    });
  } catch {
    return NextResponse.json({ videos: FALLBACK_VIDEOS });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const video = await prisma.video.create({
      data: {
        title: String(body.title || "").trim(),
        description: String(body.description || "").trim(),
        category: String(body.category || "Farm Tour").trim(),
        duration: String(body.duration || "03:00").trim(),
        thumbnailUrl: String(body.thumbnailUrl || "/images/hero-1.jpg").trim(),
        videoUrl: String(body.videoUrl || "/home").trim(),
        featured: Boolean(body.featured),
      },
    });
    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save video" },
      { status: 500 }
    );
  }
}
