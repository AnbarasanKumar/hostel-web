import { useEffect, useState } from "react";
import api from "@/lib/api";
import { getPublicRoomTypesForHostel, getHostelImages, getBranches, getHostels, fetchAllPages } from "@/lib/store";
import {
  AMENITY_LABEL, normalizeHostelType,
  resolvePublicImageUrl as resolveImageUrl, type PublicHostel as Hostel,
} from "@/lib/publicHostels";
import { toast } from "sonner";
import { toBranchInfo, type BranchInfo, type HostelWithMap, type RoomType } from "@/components/property/propertyHelpers";

/** Loads the property shell first; optional details are enriched after it renders. */
export function usePropertyData(id: string | undefined, branchId?: number) {
  const [hostel, setHostel] = useState<HostelWithMap | null>(null);
  const [allHostels, setAllHostels] = useState<Hostel[]>([]);
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // 1) Hostel-level data (reloads only when the hostel changes)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setNotFound(false); setRoomTypes([]); setHostel(null);
      try {
        const [list, rawBranches] = await Promise.all([
          fetchAllPages<Hostel>((pg, size) => getHostels(pg, size), 50),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          fetchAllPages<any>((pg, size) => getBranches(pg, size), 10).catch((err) => {
            console.error("[PropertyDetailPage] getBranches failed", err);
            return [];
          }),
        ]);
        if (cancelled) return;
        // The directory view only needs basic fields. Avoid waiting for the
        // directory's per-hostel profile and room-type requests on this page.
        setAllHostels(list);
        setBranches(rawBranches.map(toBranchInfo));

        const match = list.find((h) => String(h.id) === String(id));
        if (!match) { setNotFound(true); return; }
        setHostel(match);

        setLoading(false);

        // These requests are useful enhancements, but should not hold the
        // whole property page behind its loading screen.
        void Promise.all([
          getHostelImages(Number(match.id)).then((images) => {
            if (!cancelled && images?.length) {
            const primary = images.find((i) => i.isPrimary) ?? images[0];
            const gallery = images.map((i) => resolveImageUrl(i.imageUrl)).filter((u): u is string => !!u);
            setHostel((p) => p && { ...p, image: resolveImageUrl(primary.imageUrl) || p.image, gallery });
            }
          }).catch((err) => console.error(`[PropertyDetailPage] getHostelImages(${match.id}) failed`, err)),
          api.get(`/hostels/${match.id}/profile`).then((res) => {
            const prof = res.data?.data;
            if (!cancelled && prof) {
              setHostel((p) => p && {
                ...p,
                type: p.type || normalizeHostelType(prof.hostelCategory),
                description: prof.description || p.description,
                amenities: ((prof.amenities as string[]) || []).map((k) => AMENITY_LABEL[k] ?? k),
                mapUrl: prof.mapUrl || p.mapUrl || null,
              });
            }
          }).catch(() => { /* hostel-level profile is optional */ }),
        ]);
      } catch {
        if (!cancelled) toast.error("Failed to load property details");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  // 2) Room types: per BRANCH when ?branch= is present, otherwise per hostel
  const hostelId = hostel?.id;
  const listRoomTypes = hostel?.roomTypes;

  useEffect(() => {
    if (hostelId == null || String(hostelId) !== String(id)) return;
    let cancelled = false;
    const fallback = branchId == null && listRoomTypes?.length ? listRoomTypes : null;
    if (fallback) setRoomTypes(fallback); // no empty flash

    (async () => {
      try {
        const rt = (await getPublicRoomTypesForHostel(hostelId, branchId)) as RoomType[];
        if (!cancelled) setRoomTypes(rt);
      } catch (err) {
        console.error(`[PropertyDetailPage] getPublicRoomTypesForHostel(${hostelId}, ${branchId}) failed`, err);
        if (!cancelled) setRoomTypes(fallback ?? []);
      }
    })();
    return () => { cancelled = true; };
  }, [hostelId, id, branchId, listRoomTypes]);

  return { hostel, allHostels, branches, roomTypes, loading, notFound };
}

/** Sets <title> and <meta name="description"> while the page is mounted. */
export function useDocumentMeta(title?: string, description?: string) {
  useEffect(() => {
    if (!title) return;
    const prevTitle = document.title;
    document.title = title;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    const prevDesc = meta.content;
    meta.content = (description ?? "").slice(0, 155);

    return () => {
      document.title = prevTitle;
      if (created) meta?.remove();
      else if (meta) meta.content = prevDesc;
    };
  }, [title, description]);
}
