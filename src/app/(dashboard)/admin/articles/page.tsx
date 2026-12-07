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
import { ExternalLink, FileText, Search } from 'lucide-react';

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
  _count?: { articleViews: number; citations: number };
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

  useEffect(() => {
    (async () => {
      try {
        const [aRes, vRes] = await Promise.all([
          fetch('/api/admin/articles'),
          fetch('/api/admin/volumes'),
        ]);
        if (aRes.ok) {
          const data = await aRes.json();
          setArticles(data.articles || []);
        }
        if (vRes.ok) {
          const v = await vRes.json();
          setVolumes(Array.isArray(v) ? v : (v.volumes || []));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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
          <Select value={volumeFilter} onValueChange={setVolumeFilter}>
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
            <Input placeholder="Search title / DOI..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </div>
      </div>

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
    </div>
  );
}
