'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatDate } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog';
import { ExternalLink, FileText, Pencil, Search } from 'lucide-react';

interface Article {
  id: string;
  slug: string;
  title: string;
  doi: string;
  publishedPdfUrl?: string | null;
  isPublished: boolean;
  publishedAt?: string | null;
  views: number;
  downloads: number;
  volume?: { id: string; number: number; year: number; title?: string | null };
  authors: { firstName: string; lastName: string; isCorresponding: boolean }[];
  manuscript?: { id: string; status: string } | null;
}

interface Volume {
  id: string;
  number: number;
  year: number;
  title?: string | null;
}

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [volumes, setVolumes] = useState<Volume[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [volumeFilter, setVolumeFilter] = useState('all');
  const [editing, setEditing] = useState<Article | null>(null);
  const [editDate, setEditDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  const fetchVolumes = async () => {
    const vRes = await fetch('/api/admin/volumes');
    if (vRes.ok) {
      const v = await vRes.json();
      setVolumes(Array.isArray(v) ? v : (v.volumes || []));
    }
  };

  const fetchArticles = async (p = page, s = search, v = volumeFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(limit) });
      if (s.trim()) params.set('search', s.trim());
      if (v && v !== 'all') params.set('volumeId', v);
      const aRes = await fetch(`/api/admin/articles?${params.toString()}`);
      if (aRes.ok) {
        const data = await aRes.json();
        setArticles(data.articles || []);
        setTotal(data.pagination?.total ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVolumes(); }, []);
  useEffect(() => {
    const t = setTimeout(() => { fetchArticles(page, search, volumeFilter); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, volumeFilter]);

  const openEdit = (a: Article) => {
    setEditing(a);
    const d = a.publishedAt ? new Date(a.publishedAt) : null;
    setEditDate(d ? d.toISOString().slice(0, 10) : '');
  };

  const saveDate = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/articles/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publishedAt: editDate || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update');
      setEditing(null);
      await fetchArticles(page, search, volumeFilter);
    } catch (e: any) {
      alert(e.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const filtered = articles.filter((a) => {
    if (volumeFilter !== 'all' && a.volume?.id !== volumeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${a.title} ${a.doi} ${a.slug}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white">Published Articles</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">All articles published on the journal site</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Select value={volumeFilter} onValueChange={(v) => { setVolumeFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="All Volumes" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Volumes</SelectItem>
              {volumes.map((v) => (
                <SelectItem key={v.id} value={v.id}>Vol. {v.number} ({v.year}){v.title ? ` - ${v.title}` : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative w-[260px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Search title / DOI..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
          </div>
        </div>
      </div>

      <div className="text-sm text-slate-500 dark:text-slate-400">Showing {filtered.length === 0 ? 0 : (page - 1) * limit + 1}-{(page - 1) * limit + filtered.length} of {total}</div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Authors</TableHead>
                <TableHead>Volume</TableHead>
                <TableHead>DOI</TableHead>
                <TableHead>Published</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-28">Links</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-slate-500">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-12 text-slate-500 dark:text-slate-400">No published articles found.</TableCell></TableRow>
              ) : (
                filtered.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="max-w-sm">
                      <p className="font-medium text-navy-900 dark:text-white line-clamp-2">{a.title}</p>
                      {a.manuscript?.id && <p className="text-xs text-slate-400 mt-1 font-mono">MS: {a.manuscript.id.slice(0, 8)}</p>}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600 dark:text-slate-400">
                      {a.authors?.length ? a.authors.map((au) => `${au.firstName} ${au.lastName}`).join(', ') : '-'}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600 dark:text-slate-400">
                      {a.volume ? `Vol. ${a.volume.number} (${a.volume.year})` : '-'}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-slate-600 dark:text-slate-400">{a.doi || '-'}</TableCell>
                    <TableCell className="text-sm text-slate-600 dark:text-slate-400">{a.publishedAt ? formatDate(a.publishedAt) : '-'}</TableCell>
                    <TableCell>
                      <Badge variant={a.isPublished ? 'success' : 'warning'}>{a.isPublished ? 'Published' : 'Hidden'}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" title="Edit publication date" onClick={() => openEdit(a)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Link href={`/article/${a.slug}`} target="_blank" title="View public page">
                          <Button variant="ghost" size="icon"><ExternalLink className="w-4 h-4" /></Button>
                        </Link>
                        {a.publishedPdfUrl && (
                          <a href={a.publishedPdfUrl} target="_blank" rel="noopener noreferrer" title="Open PDF">
                            <Button variant="ghost" size="icon"><FileText className="w-4 h-4" /></Button>
                          </a>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Publication Date</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4 p-4">
              <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{editing.title}</p>
              <div>
                <label className="font-medium text-slate-500 dark:text-slate-400 text-sm block mb-1">Publication Date</label>
                <Input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
                <p className="text-xs text-slate-400 mt-1">Set the correct date this article was published.</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={saveDate} loading={saving}>Save Date</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}








