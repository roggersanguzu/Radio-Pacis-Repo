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

export function SettingsManager() {
  const [data, setData] = useState<Settings | null>(null);
  const [message, setMessage] = useState("");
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

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      !current || current.heroSlides.length >= 4
        ? current
        : {
            ...current,
            heroSlides: [
              ...current.heroSlides,
              {
                id: `announcement-${Date.now()}`,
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

  function removeSlide(index: number) {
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
                Keep the existing hero foreground while rotating up to four
                clear announcement images behind it.
              </p>
            </div>
            <Link href="/admin/media">Open Media Studio →</Link>
          </header>
          <div className="carousel-settings-list">
            {data.heroSlides.slice(0, 4).map((slide, index) => (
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
                    <strong>Slide {index + 1}</strong>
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
                    Local image path
                    <input
                      value={slide.image}
                      onChange={(event) =>
                        updateSlide(index, "image", event.target.value)
                      }
                      placeholder="/uploads/image/announcement.jpg"
                    />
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
                      disabled={data.heroSlides.length <= 1}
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
            disabled={data.heroSlides.length >= 4}
          >
            + Add announcement slide{" "}
            <small>{data.heroSlides.length}/4 used</small>
          </button>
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
