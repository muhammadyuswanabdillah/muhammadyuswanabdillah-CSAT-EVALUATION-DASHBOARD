import { shrinkImage } from './csatHelpers';

export interface GitHubBannerConfig {
  folderUrl: string;
  urls: string[];
  includeDefault: boolean;
  lastSynced?: string;
}

export const PRESET_GITHUB_BANNER_URLS: string[] = [
  'https://raw.githubusercontent.com/muhammadyuswanabdillah/CSAT-EVALUATION-DASHBOARD/main/public/assets/CSAT%20Dashboard%20Evaluasi%20L1%20DMS.png',
  'https://raw.githubusercontent.com/muhammadyuswanabdillah/CSAT-EVALUATION-DASHBOARD/main/public/assets/L1%20DMS%20CSAT%20Dashboard%20Celebration.png',
  'https://raw.githubusercontent.com/muhammadyuswanabdillah/CSAT-EVALUATION-DASHBOARD/main/public/assets/L1%20DMS%20CSAT%20Dashboard%20Team.png',
];

export const DEFAULT_GITHUB_BANNER_CONFIG: GitHubBannerConfig = {
  folderUrl: '',
  urls: PRESET_GITHUB_BANNER_URLS,
  includeDefault: true,
};

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i;

export function normalizeGitHubImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Convert github.com/owner/repo/blob/branch/path -> raw.githubusercontent.com/owner/repo/branch/path
  const blobMatch = trimmed.match(
    /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/i
  );
  if (blobMatch) {
    const [, owner, repo, rest] = blobMatch;
    return `https://raw.githubusercontent.com/${owner}/${repo}/${rest}`;
  }

  // Accept raw.githubusercontent.com or other direct https image URLs
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export interface ParsedGitHubFile {
  owner: string;
  repo: string;
  branch: string;
  path: string;
}

export function parseGitHubFileUrl(raw: string): ParsedGitHubFile | null {
  const normalized = normalizeGitHubImageUrl(raw);
  if (!normalized) return null;
  const clean = normalized.split('?')[0];
  const m = clean.match(
    /^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i
  );
  if (!m) return null;
  return {
    owner: m[1],
    repo: m[2],
    branch: decodeURIComponent(m[3]),
    path: m[4]
      .split('/')
      .map((seg) => decodeURIComponent(seg))
      .join('/'),
  };
}

export interface ParsedGitHubFolder {
  owner: string;
  repo: string;
  branch?: string;
  path: string;
}

export function parseGitHubFolderUrl(raw: string): ParsedGitHubFolder | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;

  // Full GitHub URL with /tree/branch/optional-path
  const treeMatch = trimmed.match(
    /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)(?:\/(.*))?$/i
  );
  if (treeMatch) {
    return {
      owner: treeMatch[1],
      repo: treeMatch[2].replace(/\.git$/i, ''),
      branch: treeMatch[3],
      path: (treeMatch[4] || '')
        .split('/')
        .filter(Boolean)
        .map((s) => decodeURIComponent(s))
        .join('/'),
    };
  }

  // Root repo URL: https://github.com/owner/repo
  const repoMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)$/i);
  if (repoMatch) {
    return {
      owner: repoMatch[1],
      repo: repoMatch[2].replace(/\.git$/i, ''),
      path: '',
    };
  }

  // Shorthand owner/repo or owner/repo/path
  if (!/^https?:\/\//i.test(trimmed)) {
    const parts = trimmed.split('/').filter(Boolean);
    if (parts.length >= 2) {
      return {
        owner: parts[0],
        repo: parts[1].replace(/\.git$/i, ''),
        path: parts.slice(2).join('/'),
      };
    }
  }

  return null;
}

interface GitHubContentItem {
  name: string;
  path: string;
  type: 'file' | 'dir' | string;
  download_url: string | null;
}

async function fetchContents(
  owner: string,
  repo: string,
  path: string,
  branch?: string,
  token?: string
): Promise<GitHubContentItem[]> {
  const cleanPath = path ? `/${path.split('/').map(encodeURIComponent).join('/')}` : '';
  const query = branch ? `?ref=${encodeURIComponent(branch)}` : '';
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents${cleanPath}${query}`;

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(
        'Repositori atau folder GitHub tidak ditemukan (pastikan repo bersifat Public, atau masukkan Token GitHub jika Private).'
      );
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        'Akses GitHub API ditolak. Periksa kembali Token GitHub atau ubah visibilitas repo menjadi Public.'
      );
    }
    throw new Error(`Gagal memuat GitHub (HTTP ${res.status})`);
  }

  const data = (await res.json()) as GitHubContentItem | GitHubContentItem[];
  return Array.isArray(data) ? data : [data];
}

export async function fetchGitHubFolderImages(
  folderUrl: string,
  token?: string
): Promise<{ urls: string[]; checkedPath: string }> {
  const parsed = parseGitHubFolderUrl(folderUrl);
  if (!parsed) {
    throw new Error(
      'Format link folder GitHub tidak valid. Contoh: https://github.com/user/repo/tree/main/banners'
    );
  }

  const items = await fetchContents(parsed.owner, parsed.repo, parsed.path, parsed.branch, token);
  const directImages = items
    .filter((item) => item.type === 'file' && IMAGE_EXT_RE.test(item.name) && item.download_url)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((item) => item.download_url as string);

  if (directImages.length > 0 || parsed.path) {
    if (directImages.length === 0) {
      throw new Error(
        `Tidak ada file gambar (.jpg, .png, .webp, .gif, .svg) di folder "${parsed.path || '/'}".`
      );
    }
    return { urls: directImages, checkedPath: parsed.path || '/' };
  }

  // If user pasted repo root with no images directly at root, check common banner folders
  const preferredDirs = ['banners', 'banner', 'assets', 'images', 'img', 'public'];
  const dirs = items
    .filter((i) => i.type === 'dir')
    .sort((a, b) => {
      const ia = preferredDirs.indexOf(a.name.toLowerCase());
      const ib = preferredDirs.indexOf(b.name.toLowerCase());
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

  for (const dir of dirs) {
    if (!preferredDirs.includes(dir.name.toLowerCase())) continue;
    const subItems = await fetchContents(parsed.owner, parsed.repo, dir.path, parsed.branch, token);
    const subImages = subItems
      .filter((item) => item.type === 'file' && IMAGE_EXT_RE.test(item.name) && item.download_url)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((item) => item.download_url as string);
    if (subImages.length > 0) {
      return { urls: subImages, checkedPath: dir.path };
    }
  }

  throw new Error(
    'Tidak ditemukan gambar di root repositori maupun folder banners/assets/images. Buka folder gambar di GitHub lalu salin URL-nya (mengandung /tree/...).'
  );
}

function base64ToBlob(b64: string, mimeType = 'image/png'): Blob {
  const clean = b64.replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function importGitHubImagesWithToken(
  urls: string[],
  token: string
): Promise<string[]> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new Error('Masukkan Token GitHub terlebih dahulu untuk mengunduh gambar dari repo privat.');
  }

  const parsedList = urls
    .map((u) => parseGitHubFileUrl(u))
    .filter((p): p is ParsedGitHubFile => Boolean(p));

  if (!parsedList.length) {
    throw new Error('Tidak ada link file GitHub yang valid untuk diimpor.');
  }

  // Verify repository access with the provided token first for clear diagnostics
  const first = parsedList[0];
  const repoCheck = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(first.owner)}/${encodeURIComponent(
      first.repo
    )}`,
    {
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: 'application/vnd.github+json',
      },
    }
  );
  if (!repoCheck.ok) {
    if (repoCheck.status === 401) {
      throw new Error('Token GitHub tidak valid atau sudah kedaluwarsa (HTTP 401).');
    }
    throw new Error(
      `Token belum memiliki akses ke repo "${first.owner}/${first.repo}" (HTTP ${repoCheck.status}). Pada Fine-grained token pastikan Repository access memilih repo tersebut & Contents = Read-only, atau gunakan Classic token (centang "repo").`
    );
  }

  const results: string[] = [];
  for (const parsed of parsedList) {
    const cleanPath = parsed.path.split('/').map(encodeURIComponent).join('/');
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(
      parsed.owner
    )}/${encodeURIComponent(parsed.repo)}/contents/${cleanPath}?ref=${encodeURIComponent(
      parsed.branch
    )}`;
    const res = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (!res.ok) {
      throw new Error(
        `File "${parsed.path}" tidak ditemukan di branch "${parsed.branch}" (HTTP ${res.status}). Pastikan izin Contents = Read-only dan nama file/branch sesuai.`
      );
    }

    const meta = (await res.json()) as {
      content?: string;
      encoding?: string;
      sha?: string;
    };

    let blob: Blob;
    if (meta.content && meta.encoding === 'base64') {
      blob = base64ToBlob(meta.content);
    } else if (meta.sha) {
      // Files > 1 MB require fetching via Git Blobs API
      const blobRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(
          parsed.repo
        )}/git/blobs/${encodeURIComponent(meta.sha)}`,
        {
          headers: {
            Authorization: `Bearer ${cleanToken}`,
            Accept: 'application/vnd.github+json',
          },
        }
      );
      if (!blobRes.ok) {
        throw new Error(`Gagal membaca isi file "${parsed.path}" (HTTP ${blobRes.status}).`);
      }
      const blobJson = (await blobRes.json()) as { content?: string; encoding?: string };
      if (!blobJson.content) {
        throw new Error(`Isi file "${parsed.path}" kosong.`);
      }
      blob = base64ToBlob(blobJson.content);
    } else {
      throw new Error(`Format respons GitHub untuk "${parsed.path}" tidak dikenali.`);
    }

    const compressed = await shrinkImage(blob);
    results.push(compressed);
  }

  if (!results.length) {
    throw new Error('Tidak ada link gambar GitHub yang berhasil diimpor.');
  }
  return results;
}
