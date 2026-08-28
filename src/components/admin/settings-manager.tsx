"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { HeroSlide } from "@/lib/content";

type Settings = {
  heroEyebrow: string;
  heroLineOne: string;
  heroLineTwo: string;
  heroDescription: string;
  announcement: string;
  primaryColor: string;
  accentColor: string;
  contactPhone: string;
  contactEmail: string;
  whatsappNumber: string;
  adminPrimaryColor: string;
  adminAccentColor: string;
  adminSidebarColor: string;
  adminBackgroundColor: string;
  adminCardColor: string;
  heroSlides: HeroSlide[];
};
type AdvertHistory = {
  _id: string;
  slideId: string;
  kind: "image_ad" | "text_ad";
  label: string;
  headline: string;
  image: string;
  status: "active" | "inactive";
  impressions: number;
  clicks: number;
  createdAt: string;
};

export function SettingsManager() {
  const [data, setData] = useState<Settings | null>(null);
  const [message, setMessage] = useState("");
  const [slideUploading, setSlideUploading] = useState<number | null>(null);
  const [advertHistory, setAdvertHistory] = useState<AdvertHistory[]>([]);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/admin/settings").then((response) =>
      response
        .json()
        .then((result) =>
          response.ok ? setData(result) : setMessage(result.error),
        ),
    );
  }, []);
  useEffect(() => {
    fetch("/api/admin/hero-adverts")
      .then((response) => (response.ok ? response.json() : []))
      .then(setAdvertHistory)
      .catch(() => setAdvertHistory([]));
  }, [message]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!window.confirm("Publish these site and hero changes?")) return;
    const response = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...Object.fromEntries(new FormData(event.currentTarget)),
        heroSlides: data?.heroSlides || [],
      }),
    });
    const result = await response.json();
    if (response.ok) {
      setData(result);
      setMessage(
        "Settings saved. The website and dashboard theme are now updated.",
      );
      router.refresh();
    } else setMessage(result.error);
  }

  function updateSlide<K extends keyof HeroSlide>(
    index: number,
    field: K,
    value: HeroSlide[K],
  ) {
    setData((current) =>
      current
        ? {
            ...current,
            heroSlides: current.heroSlides.map((slide, slideIndex) =>
              slideIndex === index ? { ...slide, [field]: value } : slide,
            ),
          }
        : current,
    );
  }

  function addSlide() {
    setData((current) =>
      !current || current.heroSlides.length >= 10
        ? current
        : {
            ...current,
            heroSlides: [
              ...current.heroSlides,
              {
                id: `announcement-${Date.now()}`,
                kind: "image_ad",
                image: "/media/home/pacis-studio-wide.jpg",
                label: "New announcement",
                headline: "Add your announcement headline",
                link: "/",
                enabled: true,
              },
            ],
          },
    );
  }

  async function uploadSlideImage(index: number, file?: File) {
    if (!file) return;
    setSlideUploading(index);
    setMessage("Uploading hero advert image…");
    const form = new FormData();
    form.set("file", file);
    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed.");
      updateSlide(index, "image", result.url);
      updateSlide(index, "id", `advert-${Date.now()}`);
      updateSlide(index, "kind", "image_ad");
      setMessage(
        "Advert image uploaded. Save settings to publish the hero change.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to upload advert image.",
      );
    } finally {
      setSlideUploading(null);
    }
  }

  function removeSlide(index: number) {
    if (!window.confirm("Remove this hero slide from the draft?")) return;
    setData((current) =>
      !current || current.heroSlides.length <= 1
        ? current
        : {
            ...current,
            heroSlides: current.heroSlides.filter(
              (_, slideIndex) => slideIndex !== index,
            ),
          },
    );
  }

  function moveSlide(index: number, direction: -1 | 1) {
    setData((current) => {
      if (!current) return current;
      const target = index + direction;
      if (target < 0 || target >= current.heroSlides.length) return current;
      const slides = [...current.heroSlides];
      [slides[index], slides[target]] = [slides[target], slides[index]];
      return { ...current, heroSlides: slides };
    });
  }

  if (!data)
    return (
      <div className="admin-empty">
        {message || "Loading live site controls…"}
      </div>
    );

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Live experience controls</span>
          <h1>Site settings</h1>
          <p>
            Update the website content, public branding and your private
            dashboard theme.
          </p>
        </div>
      </div>
      <form className="admin-editor settings-editor" onSubmit={save}>
        <h2>Homepage hero</h2>
        <div className="admin-form-grid">
          <label className="wide">
            Eyebrow
            <input name="heroEyebrow" defaultValue={data.heroEyebrow} />
          </label>
          <label>
            First line
            <input name="heroLineOne" defaultValue={data.heroLineOne} />
          </label>
          <label>
            Second line
            <input name="heroLineTwo" defaultValue={data.heroLineTwo} />
          </label>
          <label className="wide">
            Description
            <textarea
              name="heroDescription"
              rows={3}
              defaultValue={data.heroDescription}
            />
          </label>
        </div>

        <section className="carousel-settings">
          <header>
            <div>
              <span>3D announcement background</span>
              <h2>Hero carousel</h2>
              <p>
                Keep the existing hero foreground and animations while rotating
                up to ten editable editorial, image-advert or text-advert placements
                behind it.
              </p>
            </div>
            <Link href="/admin/media">Open Media Studio →</Link>
          </header>
          <div className="carousel-settings-list">
            {data.heroSlides.slice(0, 10).map((slide, index) => (
              <article
                className={slide.enabled ? "enabled" : ""}
                key={slide.id}
              >
                <div className="carousel-slide-preview">
                  <Image
                    src={slide.image || "/media/home/pacis-studio-wide.jpg"}
                    alt=""
                    fill
                    sizes="180px"
                  />
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </div>
                <div className="carousel-slide-fields">
                  <div className="carousel-slide-head">
                    <strong>
                      {`Hero slide ${index + 1}`}
                    </strong>
                    <label>
                      <input
                        type="checkbox"
                        checked={slide.enabled}
                        onChange={(event) =>
                          updateSlide(index, "enabled", event.target.checked)
                        }
                      />
                      Visible
                    </label>
                  </div>
                  <label>
                    Placement type
                    <select
                      value={slide.kind || "editorial"}
                      onChange={(event) =>
                        updateSlide(
                          index,
                          "kind",
                          event.target.value as HeroSlide["kind"],
                        )
                      }
                    >
                      <option value="editorial">Editorial hero slide</option>
                      <option value="image_ad">Image advert carousel</option>
                      <option value="text_ad">Animated text advert</option>
                    </select>
                  </label>
                  <label>
                    Local image path
                    <input
                      value={slide.image}
                      onChange={(event) =>
                        updateSlide(index, "image", event.target.value)
                      }
                      placeholder="/uploads/image/announcement.jpg"
                    />
                  </label>
                  <label className="hero-ad-upload">
                      Upload hero image
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        disabled={slideUploading === index}
                        onChange={(event) =>
                          void uploadSlideImage(index, event.target.files?.[0])
                        }
                      />
                      <small>
                        {slideUploading === index
                          ? "Uploading…"
                          : "Choose an advert or campaign image"}
                      </small>
                  </label>
                  <div>
                    <label>
                      Small label
                      <input
                        value={slide.label}
                        onChange={(event) =>
                          updateSlide(index, "label", event.target.value)
                        }
                        maxLength={80}
                      />
                    </label>
                    <label>
                      Announcement link
                      <input
                        value={slide.link}
                        onChange={(event) =>
                          updateSlide(index, "link", event.target.value)
                        }
                        placeholder="/news/story"
                      />
                    </label>
                  </div>
                  <label>
                    Headline
                    <input
                      value={slide.headline}
                      onChange={(event) =>
                        updateSlide(index, "headline", event.target.value)
                      }
                      maxLength={140}
                    />
                  </label>
                  <footer>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveSlide(index, -1)}
                    >
                      ← Earlier
                    </button>
                    <button
                      type="button"
                      disabled={index === data.heroSlides.length - 1}
                      onClick={() => moveSlide(index, 1)}
                    >
                      Later →
                    </button>
                    <button
                      className="remove"
                      type="button"
                      onClick={() => removeSlide(index)}
                    >
                      Remove
                    </button>
                  </footer>
                </div>
              </article>
            ))}
          </div>
          <button
            className="carousel-add"
            type="button"
            onClick={addSlide}
            disabled={data.heroSlides.length >= 10}
          >
            + Add announcement slide{" "}
            <small>{data.heroSlides.length}/10 used</small>
          </button>
        </section>

        <section className="hero-advert-history">
          <header>
            <div>
              <span>Permanent audit trail</span>
              <h2>Hero advert history & analytics</h2>
            </div>
            <strong>{advertHistory.length} uploaded</strong>
          </header>
          <div>
            {advertHistory.length ? (
              advertHistory.map((advert) => (
                <article key={advert._id}>
                  {advert.image && (
                    <Image src={advert.image} alt="" width={90} height={64} />
                  )}
                  <div>
                    <span className={`status-${advert.status}`}>
                      {advert.status}
                    </span>
                    <strong>
                      {advert.headline || advert.label || "Untitled advert"}
                    </strong>
                    <small>
                      {advert.kind === "text_ad"
                        ? "Animated text"
                        : "Image carousel"}{" "}
                      · {new Date(advert.createdAt).toLocaleDateString("en-UG")}
                    </small>
                  </div>
                  <dl>
                    <div>
                      <dt>Impressions</dt>
                      <dd>{advert.impressions.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>Clicks</dt>
                      <dd>{advert.clicks.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>CTR</dt>
                      <dd>
                        {advert.impressions
                          ? `${((advert.clicks / advert.impressions) * 100).toFixed(1)}%`
                          : "0.0%"}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))
            ) : (
              <p>
                No hero adverts have been published yet. Every future upload
                will remain visible here, including inactive campaigns.
              </p>
            )}
          </div>
        </section>

        <h2>Global details</h2>
        <div className="admin-form-grid">
          <label className="wide">
            Announcement bar
            <input name="announcement" defaultValue={data.announcement} />
          </label>
          <label>
            Phone
            <input name="contactPhone" defaultValue={data.contactPhone} />
          </label>
          <label>
            Email
            <input
              name="contactEmail"
              type="email"
              defaultValue={data.contactEmail}
            />
          </label>
          <label>
            WhatsApp number
            <input name="whatsappNumber" defaultValue={data.whatsappNumber} />
          </label>
          <label>
            Website primary colour
            <input
              className="color-input"
              name="primaryColor"
              type="color"
              defaultValue={data.primaryColor}
            />
          </label>
          <label>
            Website accent colour
            <input
              className="color-input"
              name="accentColor"
              type="color"
              defaultValue={data.accentColor}
            />
          </label>
        </div>

        <h2>Admin dashboard theme</h2>
        <p className="settings-help">
          Choose the dashboard palette. Changes are stored in MongoDB and apply
          to every admin account.
        </p>
        <div className="admin-theme-controls">
          <label>
            <span>Primary</span>
            <input
              name="adminPrimaryColor"
              type="color"
              defaultValue={data.adminPrimaryColor}
            />
          </label>
          <label>
            <span>Accent</span>
            <input
              name="adminAccentColor"
              type="color"
              defaultValue={data.adminAccentColor}
            />
          </label>
          <label>
            <span>Sidebar</span>
            <input
              name="adminSidebarColor"
              type="color"
              defaultValue={data.adminSidebarColor}
            />
          </label>
          <label>
            <span>Background</span>
            <input
              name="adminBackgroundColor"
              type="color"
              defaultValue={data.adminBackgroundColor}
            />
          </label>
          <label>
            <span>Cards</span>
            <input
              name="adminCardColor"
              type="color"
              defaultValue={data.adminCardColor}
            />
          </label>
        </div>

        <button className="admin-primary">Save all settings</button>
        <p className="admin-flash" aria-live="polite">
          {message}
        </p>
      </form>
    </>
  );
}
