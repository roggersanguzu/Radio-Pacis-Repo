import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getAdminStats } from "@/lib/admin-stats";

export default async function AdminOverview() {
  const [user, stats] = await Promise.all([getSession(), getAdminStats()]);
  const maxActivity = Math.max(1, ...stats.dailyActivity.map((item: { count: number }) => item.count));
  const maxType = Math.max(1, ...stats.types.map((item: { count: number }) => item.count));

  return <main className="admin-main">
    {!stats.databaseAvailable && <div className="admin-database-notice" role="status"><strong>Recovery mode</strong><span>The dashboard is showing cached Radio Pacis information while the database reconnects. Editing will resume automatically when the database is available.</span></div>}
    <div className="admin-page-heading"><div><span>Live operations</span><h1>Good day, {user?.name.split(" ")[0]}.</h1><p>Audience, editorial and broadcast activity at a glance.</p></div><Link className="admin-primary" href="/admin/content">+ Create content</Link></div>
    <section className="admin-stats">
      <Link href="/admin/content"><span>Published content</span><strong>{stats.published.toLocaleString()}</strong><small>{stats.drafts} drafts waiting</small></Link>
      <Link href="/admin/inquiries"><span>New enquiries</span><strong>{stats.newInquiries}</strong><small>{stats.totalInquiries} total messages</small></Link>
      <Link href="/admin/media"><span>Local media library</span><strong>{stats.media.toLocaleString()}</strong><small>Images and broadcast assets</small></Link>
      <Link href="/admin/stations"><span>Radio streams</span><strong>{stats.stations}/4</strong><small><i /> Channels configured</small></Link>
      <Link href="/admin/users"><span>Team access</span><strong>{stats.users}</strong><small>{stats.subscribers} newsletter listeners</small></Link>
      <Link href="/admin/settings"><span>Hero adverts</span><strong>{stats.heroAdverts.active}</strong><small>{stats.heroAdverts.uploaded} campaigns in audit trail</small></Link>
    </section>
    <section className="admin-advert-analytics"><header><div><span>Hero advertising</span><h2>Campaign performance</h2></div><Link href="/admin/settings">Manage adverts →</Link></header><div><article><small>Total impressions</small><strong>{stats.heroAdverts.impressions.toLocaleString()}</strong></article><article><small>Advert clicks</small><strong>{stats.heroAdverts.clicks.toLocaleString()}</strong></article><article><small>Overall CTR</small><strong>{stats.heroAdverts.impressions ? `${(stats.heroAdverts.clicks / stats.heroAdverts.impressions * 100).toFixed(1)}%` : "0.0%"}</strong></article><article><small>Uploaded campaigns</small><strong>{stats.heroAdverts.uploaded}</strong></article></div></section>
    <section className="admin-analytics-grid">
      <article className="admin-chart"><header><div><span>Publishing pulse</span><h2>Last seven days</h2></div><strong>{stats.dailyActivity.reduce((sum: number, item: { count: number }) => sum + item.count, 0)} new</strong></header><div className="admin-bars">{stats.dailyActivity.map((item: { date: string; label: string; count: number }) => <div key={item.date}><span>{item.count}</span><i style={{ height: `${Math.max(4, item.count / maxActivity * 100)}%` }} /><small>{item.label}</small></div>)}</div></article>
      <article className="admin-chart admin-type-chart"><header><div><span>Content mix</span><h2>Published library</h2></div><Link href="/admin/content">Manage →</Link></header><div>{stats.types.slice(0, 6).map((item: { _id: string; count: number }) => <p key={item._id}><span><b>{item._id}</b><small>{item.count.toLocaleString()}</small></span><i><b style={{ width: `${item.count / maxType * 100}%` }} /></i></p>)}</div></article>
    </section>
    <section className="admin-live-board"><header><div><span>Live across Northern Uganda</span><h2>On air now</h2></div><Link href="/admin/stations"><i /> All systems live</Link></header><div>{stats.onAir.map((station: { frequency: string; location: string; title: string; start: string; accent: string }) => <Link href="/admin/stations" key={station.frequency} style={{ "--station-color": station.accent } as React.CSSProperties}><span>{station.frequency}<small>{station.location}</small></span><div><i /> Live now<h3>{station.title}</h3><small>Since {station.start}</small></div></Link>)}</div></section>
    <section className="admin-action-grid">
      <Link href="/admin/content"><b>◫</b><span><strong>Editorial studio</strong><small>Publish news, programmes, jobs and announcements.</small></span><i>→</i></Link>
      <Link href="/admin/inquiries"><b>✉</b><span><strong>Listener enquiries</strong><small>Read, assign and resolve incoming messages.</small></span><i>→</i></Link>
      <Link href="/admin/settings"><b>⚙</b><span><strong>Site controls</strong><small>Change branding, contact details and dashboard appearance.</small></span><i>→</i></Link>
      <Link href="/admin/media"><b>◉</b><span><strong>Media studio</strong><small>Add locally stored images for stories and programmes.</small></span><i>→</i></Link>
    </section>
    <section className="admin-recent"><header><span>Latest activity</span><Link href="/admin/content">View all content →</Link></header>{stats.recentContent.map((item: { _id: string; title: string; type: string; status: string; createdAt: string }) => <Link href="/admin/content" key={item._id}><span className={`status-${item.status}`}>{item.status}</span><strong>{item.title}</strong><small>{item.type} · {new Date(item.createdAt).toLocaleString("en-UG", { dateStyle: "medium", timeStyle: "short" })}</small></Link>)}</section>
  </main>;
}
