import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import {
  PenTool,
  Archive,
  Music,
  Download,
  Share2,
  Search,
  ChevronRight,
  X,
  Lock,
  Edit3,
  ExternalLink,
  LogOut,
  AlertCircle,
  LayoutDashboard,
  FileText,
  Megaphone,
  Users,
  Tag,
  Save,
  Check,
  Loader2,
  Disc3,
  Play,
  Pause,
} from 'lucide-react';
import { firebaseConfig } from './firebaseConfig';

// Initialize Firebase safely
let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (err) {
  console.error('Firebase initialization warning:', err);
}

const DEFAULT_CMS = {
  siteTitle: 'WNMS: FINAL NOTES',
  domain: 'wnmsfinalnotes.com',
  tagline: 'For all the words left unsaid.',
  heroDescription:
    "Some things are easier to write than to say. Leave your thoughts, confessions, reflections, or unsent letters here. No names, no judgment, just words that deserve a place to exist.",
  primaryButtonLabel: 'WRITE A NOTE',
  secondaryButtonLabel: 'EXPLORE THE NOTES',
  introTitle: 'A space for your untold stories.',
  introBody:
    "Whether it's something you've been holding onto, a feeling you can't explain, a little appreciation, a confession, or simply a random thought at 2 AM, this space is yours.",
  introReminder: "You don't have to tell us who you are. Just tell us what you feel.",
  featuredSectionTitle: 'SELECTED LETTERS FROM THE ARCHIVE',
  closingTitle: 'Have something sitting heavy on your chest?',
  closingBody: 'Put it into paper. Attach a song. Leave it here quietly.',
  writeInstructions:
    'Write freely without signing your name. Optionally attach a song that carries the mood of your letter.',
  privacyNotice:
    'Submissions are completely anonymous to the public—we never ask for your name, email, or account. However, every letter is reviewed by authorized WNMS moderators before appearing in the public archive to prevent harassment, hate speech, threats, or private personal data.',
  archiveIntro:
    "Every letter holds a story. Maybe somewhere in these words, you'll find a little piece of yourself.",
  instagramHandle: '@wnms',
  instagramUrl: 'https://instagram.com/wnms',
  footerCopyright: '© 2026 WNMS: FINAL NOTES · wnmsfinalnotes.com · All rights reserved.',
  showFeaturedSection: true,
  showIntroSection: true,
  showClosingSection: true,
  categories: [
    'Reflection',
    'Confession',
    'Unsent Letters',
    'Appreciation',
    'Memories',
    'Heartbreak',
    'Random Thoughts',
    'Anything Else',
  ],
};

const BANNED_PATTERNS = [
  /\b(kill yourself|kys|go die)\b/i,
  /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/,
];

function formatDate(ts) {
  if (!ts) {
    return new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getSpotifyEmbedUrl(link) {
  if (!link) return null;
  const match = link.match(/spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist)\/([a-zA-Z0-9]+)/);
  if (match) {
    return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`;
  }
  return null;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// Typographic Editorial Brand Stamp ("WE'RE   NOT / MERELY STRANGERS")
const EditorialBrandStamp = ({ className = '' }) => (
  <div
    className={`bg-[#AD0102] text-white rounded-2xl px-6 py-5 border-2 border-black shadow-[4px_4px_0px_#000000] select-none w-full max-w-[270px] ${className}`}
    style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}
  >
    <div className="flex items-center justify-between text-[15px] sm:text-[17px] font-bold tracking-tight leading-none mb-1.5">
      <span>WE’RE</span>
      <span>NOT</span>
    </div>
    <div className="text-[15px] sm:text-[17px] font-bold tracking-tight leading-none text-justify flex justify-between">
      <span>MERELY</span>
      <span>STRANGERS</span>
    </div>
  </div>
);

const PaperClip = ({ className = '' }) => (
  <svg
    className={className}
    width="26"
    height="54"
    viewBox="0 0 26 54"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M8 14V40C8 43.3137 10.6863 46 14 46C17.3137 46 20 43.3137 20 40V11C20 6.02944 15.9706 2 11 2C6.02944 2 2 6.02944 2 11V41C2 47.0751 6.92487 52 13 52C19.0751 52 24 47.0751 24 41V15"
      stroke="#000000"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

// Render Letter Card to Canvas Blob & DataURL (iOS + Desktop Compatible)
function renderLetterCanvas(letter, format = 'png', mode = 'card') {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  const isStory = mode === 'story';
  const width = 1080;
  const paddingX = 96;
  const innerWidth = width - paddingX * 2;
  const hasSong = !!(letter.songTitle && letter.songTitle.trim());

  ctx.font = '400 32px "Helvetica Neue", Helvetica, Arial, sans-serif';

  const rawParagraphs = (letter.content || '').split('\n');
  const wrappedLines = [];
  rawParagraphs.forEach((para) => {
    if (para.trim() === '') {
      wrappedLines.push('');
      return;
    }
    const words = para.split(' ');
    let currentLine = '';
    words.forEach((word) => {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > innerWidth - 64) {
        wrappedLines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });
    if (currentLine) wrappedLines.push(currentLine);
  });

  const lineHeight = 50;
  const headerHeight = 250;
  const songBoxHeight = hasSong ? 165 : 20;
  const footerHeight = 135;
  const bodyHeight = Math.max(300, wrappedLines.length * lineHeight + 60);
  const totalCardHeight = headerHeight + bodyHeight + songBoxHeight + footerHeight;

  const height = isStory ? Math.max(1920, totalCardHeight + 240) : totalCardHeight;
  canvas.width = width;
  canvas.height = height;

  // Base background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const offsetY = isStory ? Math.max(120, (height - totalCardHeight) / 2) : 0;

  // Outer rounded editorial card border
  ctx.save();
  drawRoundedRect(ctx, 40, offsetY + 40, width - 80, totalCardHeight - 80, 44);
  ctx.clip();

  // Red top accent bar
  ctx.fillStyle = '#AD0102';
  ctx.fillRect(40, offsetY + 40, width - 80, 18);
  ctx.restore();

  drawRoundedRect(ctx, 40, offsetY + 40, width - 80, totalCardHeight - 80, 44);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Rounded Category Pill
  ctx.fillStyle = '#AD0102';
  const catText = (letter.category || 'UNSENT LETTERS').toUpperCase();
  ctx.font = '700 22px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const catWidth = ctx.measureText(catText).width + 48;
  drawRoundedRect(ctx, paddingX, offsetY + 95, catWidth, 46, 23);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(catText, paddingX + 24, offsetY + 125);

  // Date
  ctx.fillStyle = '#000000';
  ctx.font = '500 22px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const dateText = formatDate(letter.createdAt);
  const dateWidth = ctx.measureText(dateText).width;
  ctx.fillText(dateText, width - paddingX - dateWidth, offsetY + 125);

  // Divider line
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(paddingX, offsetY + 170);
  ctx.lineTo(width - paddingX, offsetY + 170);
  ctx.stroke();

  // Letter body
  let cursorY = offsetY + 235;
  ctx.font = '400 32px "Helvetica Neue", Helvetica, Arial, sans-serif';
  wrappedLines.forEach((line) => {
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(paddingX, cursorY + 12);
    ctx.lineTo(width - paddingX, cursorY + 12);
    ctx.stroke();

    ctx.fillStyle = '#000000';
    ctx.fillText(line, paddingX, cursorY);
    cursorY += lineHeight;
  });

  // Optional Rounded Song Box
  const songY = offsetY + headerHeight + bodyHeight;
  if (hasSong) {
    drawRoundedRect(ctx, paddingX, songY, innerWidth, 128, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#AD0102';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#AD0102';
    ctx.font = '700 18px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ctx.fillText('ATTACHED SOUNDTRACK', paddingX + 32, songY + 38);

    ctx.fillStyle = '#000000';
    ctx.font = '700 28px "Helvetica Neue", Helvetica, Arial, sans-serif';
    const songTitle = letter.songTitle.slice(0, 44);
    ctx.fillText(songTitle, paddingX + 32, songY + 76);

    ctx.font = '400 22px "Helvetica Neue", Helvetica, Arial, sans-serif';
    const artistName = (letter.artistName || 'Unknown Artist').slice(0, 50);
    ctx.fillText(`by ${artistName}`, paddingX + 32, songY + 108);
  }

  // Single-sentence centered footer: "we're not merely strangers."
  const footY = songY + (hasSong ? 185 : 35);
  ctx.fillStyle = '#000000';
  ctx.font = '700 25px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const footerText = "we're not merely strangers.";
  const footWidth = ctx.measureText(footerText).width;
  ctx.fillText(footerText, (width - footWidth) / 2, footY);

  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const filename = `WNMS-Final-Note-${isStory ? 'Story-' : ''}${Date.now()}.${format}`;
  const dataUrl = canvas.toDataURL(mimeType, 0.96);

  return { canvas, mimeType, filename, dataUrl };
}

function isIOSDevice() {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

async function exportLetterToImage(letter, format = 'png', mode = 'card', onFallbackPreview) {
  const { canvas, mimeType, filename, dataUrl } = renderLetterCanvas(letter, format, mode);

  // Convert canvas to Blob for reliable mobile & desktop handling
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, 0.96));

  if (blob && isIOSDevice()) {
    const file = new File([blob], filename, { type: mimeType });
    // Use native iOS Share Sheet ("Save Image" directly to Camera Roll)
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: 'WNMS: FINAL NOTES',
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    // Fallback for iOS in-app browsers (Instagram/TikTok) where Share API is restricted
    if (onFallbackPreview) {
      onFallbackPreview({ dataUrl, filename });
      return;
    }
  }

  // Standard Desktop / Android download via Blob Object URL
  if (blob) {
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = blobUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } else {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  }
}

// Inline Web Audio + Spotify Player Card (Works directly on iOS Safari & Desktop)
const SpotifySongCard = ({ letter }) => {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resolvedPreviewUrl, setResolvedPreviewUrl] = useState(letter?.previewUrl || '');
  const [resolvedArt, setResolvedArt] = useState(letter?.albumArt || '');
  const [loadingAudio, setLoadingAudio] = useState(false);

  const embedUrl = getSpotifyEmbedUrl(letter?.songLink);

  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setResolvedPreviewUrl(letter?.previewUrl || '');
    setResolvedArt(letter?.albumArt || '');
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [letter?.id, letter?.songTitle, letter?.previewUrl, letter?.albumArt]);

  useEffect(() => {
    if (!letter?.songTitle || resolvedPreviewUrl || embedUrl) return;
    let active = true;
    const query = `${letter.songTitle} ${letter.artistName || ''}`.trim();
    fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=1`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const match = data?.results?.[0];
        if (match?.previewUrl) {
          setResolvedPreviewUrl(match.previewUrl);
          if (!resolvedArt && match.artworkUrl100) {
            setResolvedArt(match.artworkUrl100.replace('100x100bb', '300x300bb'));
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [letter?.songTitle, letter?.artistName, resolvedPreviewUrl, resolvedArt, embedUrl]);

  if (!letter?.songTitle) return null;

  if (embedUrl) {
    return (
      <div className="rounded-2xl overflow-hidden border-2 border-black bg-black">
        <iframe
          title={`Spotify Player - ${letter.songTitle}`}
          src={embedUrl}
          width="100%"
          height="152"
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="block"
        />
      </div>
    );
  }

  const toggleAudioPlay = async (e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      setLoadingAudio(true);
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      console.error('Audio playback error:', err);
      setIsPlaying(false);
    } finally {
      setLoadingAudio(false);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-black bg-[#191414] text-white p-4 sm:p-5">
      {resolvedPreviewUrl && (
        <audio
          ref={audioRef}
          src={resolvedPreviewUrl}
          preload="metadata"
          playsInline
          onTimeUpdate={() => {
            const audio = audioRef.current;
            if (audio && audio.duration) {
              setProgress((audio.currentTime / audio.duration) * 100);
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            setProgress(0);
          }}
        />
      )}

      <div className="flex items-center gap-4">
        {resolvedArt ? (
          <img
            src={resolvedArt}
            alt={letter.songTitle}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 border border-white/20"
          />
        ) : (
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#AD0102] flex items-center justify-center shrink-0">
            <Disc3 className={`w-8 h-8 text-white ${isPlaying ? 'animate-spin' : ''}`} />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#1DB954] mb-1">
            <Music className="w-3 h-3" /> {resolvedPreviewUrl ? 'In-Web Audio Preview' : 'Attached Soundtrack'}
          </span>
          <p className="font-bold text-base sm:text-lg truncate text-white">{letter.songTitle}</p>
          <p className="text-xs sm:text-sm text-white/75 truncate">{letter.artistName}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {resolvedPreviewUrl && (
            <button
              type="button"
              onClick={toggleAudioPlay}
              aria-label={isPlaying ? 'Pause song' : 'Play song'}
              className="bg-[#1DB954] text-black text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-full hover:opacity-90 flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              {loadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-black" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-black" /> Play
                </>
              )}
            </button>
          )}

          {letter.songLink && (
            <a
              href={letter.songLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title="Open in Spotify"
              className="border border-white/30 text-white text-xs font-bold uppercase tracking-wider p-2.5 rounded-full hover:bg-white hover:text-black transition-colors flex items-center justify-center"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {resolvedPreviewUrl && (
        <div className="mt-3.5 w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1DB954] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default function WNMSFinalNotes() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('home');
  const [cms, setCms] = useState(DEFAULT_CMS);
  const [draftCms, setDraftCms] = useState(DEFAULT_CMS);
  const [letters, setLetters] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  // Write form state
  const [category, setCategory] = useState('Unsent Letters');
  const [content, setContent] = useState('');
  const [songSearchQuery, setSongSearchQuery] = useState('');
  const [songResults, setSongResults] = useState([]);
  const [searchingSongs, setSearchingSongs] = useState(false);
  const [selectedSong, setSelectedSong] = useState(null);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [generatedLetter, setGeneratedLetter] = useState(null);

  // iOS Fallback Save Modal state
  const [iosSavePreview, setIosSavePreview] = useState(null);

  // Archive filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(9);
  const [activeLetterModal, setActiveLetterModal] = useState(null);

  // Admin state
  const [isAdminAuth, setIsAdminAuth] = useState(() => {
    return sessionStorage.getItem('wnms_admin_logged_in') === 'true';
  });
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');
  const [adminTab, setAdminTab] = useState('overview');
  const [adminFilterStatus, setAdminFilterStatus] = useState('all');
  const [adminSearch, setAdminSearch] = useState('');
  const [selectedLetterIds, setSelectedLetterIds] = useState([]);
  const [editingLetter, setEditingLetter] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newAnnouncement, setNewAnnouncement] = useState('');
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [cmsToast, setCmsToast] = useState('');

  const textareaRef = useRef(null);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    signInAnonymously(auth).catch((err) => console.error('Auth error:', err));
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }

    const unsubCms = onSnapshot(
      doc(db, 'wnms_settings', 'published'),
      (snap) => {
        if (snap.exists()) {
          const merged = { ...DEFAULT_CMS, ...snap.data() };
          setCms(merged);
          setDraftCms(merged);
        }
      },
      (err) => console.error('CMS sync error:', err)
    );

    const unsubLetters = onSnapshot(
      collection(db, 'wnms_letters'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLetters(list);
        setLoading(false);
      },
      (err) => {
        console.error('Letters sync error:', err);
        setLoading(false);
      }
    );

    const unsubAnnouncements = onSnapshot(
      collection(db, 'wnms_announcements'),
      (snap) => {
        setAnnouncements(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error('Announcements sync error:', err)
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'wnms_admins'),
      (snap) => {
        setAdmins(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error('Admins sync error:', err)
    );

    return () => {
      unsubCms();
      unsubLetters();
      unsubAnnouncements();
      unsubAdmins();
    };
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.max(240, textareaRef.current.scrollHeight)}px`;
    }
  }, [content]);

  // Live Song Search via iTunes Search API (includes 30s audio previewUrl for iOS web playback)
  useEffect(() => {
    const q = songSearchQuery.trim();
    if (q.length < 2) {
      setSongResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingSongs(true);
      try {
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=6`
        );
        const data = await res.json();
        const tracks = (data.results || []).map((item) => ({
          id: String(item.trackId),
          songTitle: item.trackName,
          artistName: item.artistName,
          albumArt: item.artworkUrl100?.replace('100x100bb', '300x300bb') || '',
          previewUrl: item.previewUrl || '',
          songLink: `https://open.spotify.com/search/${encodeURIComponent(
            `${item.trackName} ${item.artistName}`
          )}`,
        }));
        setSongResults(tracks);
      } catch (err) {
        console.error('Song search error:', err);
      } finally {
        setSearchingSongs(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [songSearchQuery]);

  const showToast = (msg) => {
    setCmsToast(msg);
    setTimeout(() => setCmsToast(''), 3500);
  };

  const approvedLetters = useMemo(() => {
    return letters
      .filter((l) => l.status === 'approved')
      .sort((a, b) => {
        const orderA = typeof a.displayOrder === 'number' ? a.displayOrder : 9999;
        const orderB = typeof b.displayOrder === 'number' ? b.displayOrder : 9999;
        if (orderA !== orderB) return orderA - orderB;
        const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tB - tA;
      });
  }, [letters]);

  const featuredLetters = useMemo(() => {
    const explicitlyFeatured = approvedLetters.filter((l) => l.featured);
    return explicitlyFeatured.length > 0 ? explicitlyFeatured.slice(0, 3) : approvedLetters.slice(0, 3);
  }, [approvedLetters]);

  const filteredArchiveLetters = useMemo(() => {
    return approvedLetters
      .filter((l) => {
        if (selectedCategory !== 'All' && l.category !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchContent = (l.content || '').toLowerCase().includes(q);
          const matchSong = (l.songTitle || '').toLowerCase().includes(q);
          const matchArtist = (l.artistName || '').toLowerCase().includes(q);
          return matchContent || matchSong || matchArtist;
        }
        return true;
      })
      .sort((a, b) => {
        const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return sortOrder === 'newest' ? tB - tA : tA - tB;
      });
  }, [approvedLetters, selectedCategory, searchQuery, sortOrder]);

  const handleLetterSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const trimmed = content.trim();
    if (trimmed.length < 10) {
      setFormError('Please write at least 10 characters so your letter has room to breathe.');
      return;
    }
    if (trimmed.length > 3500) {
      setFormError('Your letter exceeds the 3,500-character limit.');
      return;
    }
    if (!privacyAccepted) {
      setFormError('Please confirm the privacy and moderation notice before sealing your letter.');
      return;
    }
    for (const pattern of BANNED_PATTERNS) {
      if (pattern.test(trimmed)) {
        setFormError(
          'Your note appears to include harmful language or private contact information. Please edit before submitting.'
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        category,
        content: trimmed,
        songTitle: selectedSong?.songTitle || '',
        artistName: selectedSong?.artistName || '',
        songLink: selectedSong?.songLink || '',
        albumArt: selectedSong?.albumArt || '',
        previewUrl: selectedSong?.previewUrl || '',
        status: 'pending',
        featured: false,
        displayOrder: 9999,
        createdAt: serverTimestamp(),
      };

      if (db) {
        await addDoc(collection(db, 'wnms_letters'), payload);
      }

      setGeneratedLetter({
        ...payload,
        createdAt: new Date(),
      });
      setContent('');
      setSelectedSong(null);
      setSongSearchQuery('');
      setSongResults([]);
      setPrivacyAccepted(false);
      setPage('generated');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setFormError('Something went wrong while sealing your letter. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    setAdminLoginError('');
    const matchedDbAdmin = admins.find(
      (a) => a.username === adminUser.trim() && a.password === adminPass
    );
    const isDefaultAdmin = adminUser.trim() === 'admin' && adminPass === 'wnms2026';

    if (matchedDbAdmin || isDefaultAdmin) {
      setIsAdminAuth(true);
      sessionStorage.setItem('wnms_admin_logged_in', 'true');
      setPage('admin');
      setAdminUser('');
      setAdminPass('');
    } else {
      setAdminLoginError('Invalid administrator credentials.');
    }
  };

  const handleAdminLogout = () => {
    setIsAdminAuth(false);
    sessionStorage.removeItem('wnms_admin_logged_in');
    setPage('home');
  };

  const publishCmsChanges = async () => {
    if (!db) return;
    try {
      await setDoc(doc(db, 'wnms_settings', 'published'), draftCms);
      setCms(draftCms);
      showToast('Published live to wnmsfinalnotes.com!');
    } catch (err) {
      console.error(err);
      showToast('Failed to publish changes.');
    }
  };

  const updateLetterStatus = async (id, status) => {
    if (!db) return;
    await updateDoc(doc(db, 'wnms_letters', id), { status });
    showToast(`Letter marked as ${status}.`);
  };

  const toggleLetterFeatured = async (letter) => {
    if (!db) return;
    await updateDoc(doc(db, 'wnms_letters', letter.id), { featured: !letter.featured });
    showToast(letter.featured ? 'Removed from featured.' : 'Added to featured letters.');
  };

  const deleteLetterRecord = async (id) => {
    if (!db) return;
    await deleteDoc(doc(db, 'wnms_letters', id));
    showToast('Letter permanently deleted.');
  };

  const saveEditedLetter = async () => {
    if (!db || !editingLetter) return;
    await updateDoc(doc(db, 'wnms_letters', editingLetter.id), {
      category: editingLetter.category,
      content: editingLetter.content,
      songTitle: editingLetter.songTitle || '',
      artistName: editingLetter.artistName || '',
      songLink: editingLetter.songLink || '',
    });
    setEditingLetter(null);
    showToast('Letter updated.');
  };

  const publishedAnnouncements = announcements.filter((a) => a.published);

  return (
    <div
      className="min-h-screen bg-white text-black flex flex-col"
      style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}
    >
      {/* Announcement Banner */}
      {publishedAnnouncements.length > 0 && page !== 'admin' && (
        <div className="bg-[#AD0102] text-white text-xs sm:text-sm py-2.5 px-4 text-center font-medium tracking-wide border-b border-black">
          {publishedAnnouncements[0].text}
        </div>
      )}

      {/* Clean Navigation Header (Single-row mobile fit) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b-2 border-black">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
          <button
            onClick={() => setPage('home')}
            className="text-left group shrink-0"
          >
            <span className="font-bold text-sm sm:text-lg tracking-tight block leading-none">
              {cms.siteTitle}
            </span>
            <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#AD0102] font-bold block mt-0.5">
              {cms.domain}
            </span>
          </button>

          <nav className="flex items-center gap-1.5 sm:gap-5">
            <button
              onClick={() => setPage('home')}
              className={`text-[11px] sm:text-sm font-bold uppercase tracking-wider px-2 py-1 rounded-full transition-colors ${
                page === 'home' ? 'text-[#AD0102] underline underline-offset-4' : 'hover:text-[#AD0102]'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setPage('archive')}
              className={`text-[11px] sm:text-sm font-bold uppercase tracking-wider px-2 py-1 rounded-full transition-colors ${
                page === 'archive'
                  ? 'text-[#AD0102] underline underline-offset-4'
                  : 'hover:text-[#AD0102]'
              }`}
            >
              Archive
            </button>
            <button
              onClick={() => setPage('write')}
              className="bg-[#AD0102] text-white text-[11px] sm:text-sm font-bold uppercase tracking-wider px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-full border border-black hover:bg-black transition-colors whitespace-nowrap"
            >
              Write a Note
            </button>
          </nav>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1">
        {/* ================= HOMEPAGE ================= */}
        {page === 'home' && (
          <div>
            {/* Hero Section */}
            <section className="border-b-2 border-black py-16 sm:py-24 px-4 sm:px-6 relative overflow-hidden">
              <div className="max-w-4xl mx-auto text-center relative">
                <div className="inline-flex items-center gap-2 border border-black rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest mb-8 bg-white">
                  <span className="w-2 h-2 rounded-full bg-[#AD0102] inline-block" />
                  Anonymous Digital Letter Archive
                </div>

                <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-black mb-6 leading-[1.04]">
                  {cms.siteTitle}
                </h1>

                <p className="text-xl sm:text-3xl font-bold text-[#AD0102] tracking-tight mb-8">
                  “{cms.tagline}”
                </p>

                <p className="max-w-2xl mx-auto text-base sm:text-lg text-black/85 leading-relaxed mb-10">
                  {cms.heroDescription}
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={() => {
                      setPage('write');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full sm:w-auto bg-[#AD0102] text-white font-bold text-sm uppercase tracking-wider px-8 py-4 rounded-full border-2 border-black shadow-[4px_4px_0px_#000000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    <PenTool className="w-4 h-4" />
                    {cms.primaryButtonLabel}
                  </button>
                  <button
                    onClick={() => {
                      setPage('archive');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full sm:w-auto bg-white text-black font-bold text-sm uppercase tracking-wider px-8 py-4 rounded-full border-2 border-black shadow-[4px_4px_0px_#AD0102] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    <Archive className="w-4 h-4" />
                    {cms.secondaryButtonLabel}
                  </button>
                </div>
              </div>
            </section>

            {/* Introduction Stationery Note Section */}
            {cms.showIntroSection && (
              <section className="py-16 sm:py-20 px-4 sm:px-6 border-b-2 border-black">
                <div className="max-w-3xl mx-auto relative">
                  <div className="absolute -top-6 right-8 z-10">
                    <PaperClip />
                  </div>
                  <div className="border-2 border-black rounded-3xl bg-white p-8 sm:p-12 shadow-[8px_8px_0px_#000000] relative">
                    <div className="w-12 h-1.5 rounded-full bg-[#AD0102] mb-6" />
                    <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-5">
                      {cms.introTitle}
                    </h2>
                    <p className="text-base sm:text-lg leading-relaxed mb-6 text-black/85">
                      {cms.introBody}
                    </p>
                    <div className="border-l-4 border-[#AD0102] pl-4 py-1">
                      <p className="font-bold text-base sm:text-lg text-black">
                        “{cms.introReminder}”
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Selected Letters Showcase */}
            {cms.showFeaturedSection && (
              <section className="py-16 sm:py-24 px-4 sm:px-6 border-b-2 border-black">
                <div className="max-w-6xl mx-auto">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-[#AD0102] block mb-2">
                        Curated Collection
                      </span>
                      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
                        {cms.featuredSectionTitle}
                      </h2>
                    </div>
                    <button
                      onClick={() => setPage('archive')}
                      className="text-sm font-bold uppercase tracking-wider text-black hover:text-[#AD0102] flex items-center gap-1"
                    >
                      Read All Letters <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {featuredLetters.length === 0 ? (
                    <div className="border-2 border-black rounded-3xl p-12 text-center">
                      <p className="text-lg font-bold mb-2">The archive is waiting for its first note.</p>
                      <p className="text-sm text-black/70 mb-6">
                        Be the first to leave an anonymous letter and dedicate a song.
                      </p>
                      <button
                        onClick={() => setPage('write')}
                        className="bg-[#AD0102] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-full border border-black"
                      >
                        Write the First Note
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {featuredLetters.map((letter) => (
                        <article
                          key={letter.id}
                          onClick={() => setActiveLetterModal(letter)}
                          className="border-2 border-black rounded-3xl bg-white p-6 flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-transform shadow-[6px_6px_0px_#000000] relative"
                        >
                          <div className="w-10 h-3 rounded-full bg-[#AD0102] absolute -top-1.5 left-7" />
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-4 pt-2">
                              <span className="bg-[#AD0102] text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                                {letter.category}
                              </span>
                              <span className="text-xs text-black/60 font-medium">
                                {formatDate(letter.createdAt)}
                              </span>
                            </div>
                            <p className="text-base leading-relaxed line-clamp-5 mb-6 whitespace-pre-line">
                              {letter.content}
                            </p>
                          </div>

                          {letter.songTitle ? (
                            <div className="border-t border-black pt-4 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                {letter.albumArt ? (
                                  <img
                                    src={letter.albumArt}
                                    alt={letter.songTitle}
                                    className="w-10 h-10 rounded-xl object-cover shrink-0 border border-black"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shrink-0">
                                    <Music className="w-4 h-4 text-[#AD0102]" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-bold truncate">{letter.songTitle}</p>
                                  <p className="text-xs text-black/70 truncate">{letter.artistName}</p>
                                </div>
                              </div>
                              <span className="text-[11px] font-bold uppercase text-[#AD0102] shrink-0">
                                Listen →
                              </span>
                            </div>
                          ) : (
                            <div className="border-t border-black/15 pt-3 flex items-center justify-between">
                              <span className="text-[11px] font-medium text-black/50">
                                we're not merely strangers.
                              </span>
                              <span className="text-[11px] font-bold uppercase text-[#AD0102]">
                                Read →
                              </span>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Closing CTA Section with "WE'RE   NOT / MERELY STRANGERS" Editorial Stamp */}
            {cms.showClosingSection && (
              <section className="py-20 px-4 sm:px-6 text-center">
                <div className="max-w-2xl mx-auto flex flex-col items-center">
                  <EditorialBrandStamp />
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mt-8 mb-4">
                    {cms.closingTitle}
                  </h2>
                  <p className="text-base sm:text-lg text-black/80 mb-8">{cms.closingBody}</p>
                  <button
                    onClick={() => {
                      setPage('write');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="bg-[#AD0102] text-white font-bold text-sm uppercase tracking-wider px-8 py-4 rounded-full border-2 border-black shadow-[4px_4px_0px_#000000] hover:bg-black transition-colors"
                  >
                    {cms.primaryButtonLabel}
                  </button>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ================= WRITE A NOTE ================= */}
        {page === 'write' && (
          <section className="py-10 sm:py-16 px-4 sm:px-6">
            <div className="max-w-2xl mx-auto">
              <div className="text-center mb-8 sm:mb-10">
                <span className="inline-block bg-[#AD0102] text-white text-[11px] font-bold uppercase tracking-widest px-3.5 py-1 rounded-full mb-3">
                  Anonymous Submission
                </span>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2.5">
                  WRITE A NOTE
                </h1>
                <p className="text-sm sm:text-base text-black/75 max-w-lg mx-auto leading-relaxed">
                  {cms.writeInstructions}
                </p>
              </div>

              <form
                onSubmit={handleLetterSubmit}
                className="border-2 border-black rounded-3xl bg-white p-5 sm:p-9 shadow-[6px_6px_0px_#000000] space-y-7"
              >
                {/* 1. Category Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-3">
                    1. Choose a Category
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {cms.categories.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setCategory(cat)}
                        className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-full border border-black transition-colors ${
                          category === cat
                            ? 'bg-[#AD0102] text-white'
                            : 'bg-white text-black hover:bg-black hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Letter Content */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider">
                      2. Your Unsent Letter
                    </label>
                    <span className="text-xs font-medium text-black/60">
                      {content.length} / 3,500
                    </span>
                  </div>
                  <div className="border-2 border-black rounded-2xl p-4 sm:p-5 bg-white">
                    <textarea
                      ref={textareaRef}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      maxLength={3500}
                      placeholder={`Dear stranger,

What's something you've been wanting to say but never had the chance to?

Take your time. This space is yours.`}
                      className="w-full min-h-[240px] resize-none border-none outline-none text-base leading-[1.95rem] bg-transparent placeholder:text-black/40"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(transparent, transparent 30px, rgba(0,0,0,0.08) 30px, rgba(0,0,0,0.08) 31px)',
                      }}
                    />
                  </div>
                </div>

                {/* 3. Optional Song Picker */}
                <div className="border-2 border-black rounded-2xl p-4 sm:p-5 bg-white">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Music className="w-4 h-4 text-[#AD0102]" />
                      <span className="text-xs font-bold uppercase tracking-wider">
                        3. Attach a Song
                      </span>
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-black/50 border border-black/30 rounded-full px-2.5 py-0.5">
                      Optional
                    </span>
                  </div>
                  <p className="text-xs text-black/70 mb-3.5">
                    Search any song title or artist below—listeners can play it directly inside your note.
                  </p>

                  {selectedSong ? (
                    <div className="rounded-2xl border-2 border-[#AD0102] bg-black text-white p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {selectedSong.albumArt ? (
                          <img
                            src={selectedSong.albumArt}
                            alt={selectedSong.songTitle}
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#AD0102] flex items-center justify-center shrink-0">
                            <Music className="w-5 h-5 text-white" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#1DB954] flex items-center gap-1">
                            <Check className="w-3 h-3" /> Selected Track
                          </span>
                          <p className="text-sm font-bold truncate">{selectedSong.songTitle}</p>
                          <p className="text-xs text-white/75 truncate">{selectedSong.artistName}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSong(null);
                          setSongSearchQuery('');
                        }}
                        className="text-xs font-bold uppercase px-3 py-1.5 rounded-full border border-white/30 hover:bg-[#AD0102] hover:border-[#AD0102] shrink-0"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-black/50" />
                        <input
                          type="text"
                          value={songSearchQuery}
                          onChange={(e) => setSongSearchQuery(e.target.value)}
                          placeholder="Search song or artist (e.g. Cigarettes After Sex, About You)..."
                          className="w-full border border-black rounded-full pl-10 pr-10 py-2.5 text-sm outline-none focus:border-[#AD0102]"
                        />
                        {searchingSongs && (
                          <Loader2 className="w-4 h-4 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 text-[#AD0102]" />
                        )}
                      </div>

                      {songResults.length > 0 && (
                        <div className="mt-2 border-2 border-black rounded-2xl overflow-hidden divide-y divide-black/15 bg-white shadow-md">
                          {songResults.map((track) => (
                            <button
                              type="button"
                              key={track.id}
                              onClick={() => {
                                setSelectedSong(track);
                                setSongResults([]);
                              }}
                              className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-black hover:text-white transition-colors group"
                            >
                              {track.albumArt ? (
                                <img
                                  src={track.albumArt}
                                  alt={track.songTitle}
                                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-[#AD0102] text-white flex items-center justify-center shrink-0">
                                  <Music className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm font-bold truncate">
                                  {track.songTitle}
                                </p>
                                <p className="text-xs opacity-70 truncate">{track.artistName}</p>
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#1DB954] text-black shrink-0">
                                Select
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 4. Privacy & Confirmation */}
                <div className="bg-white border border-black rounded-2xl p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#AD0102] mb-1">
                    Your words are yours. Make sure you're ready to let them go.
                  </p>
                  <p className="text-xs text-black/75 leading-relaxed mb-3">{cms.privacyNotice}</p>
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => setPrivacyAccepted(e.target.checked)}
                      className="mt-0.5 accent-[#AD0102] w-4 h-4 rounded"
                    />
                    <span>
                      I understand my note is anonymous to the public and reviewed before
                      publication.
                    </span>
                  </label>
                </div>

                {formError && (
                  <div className="border-2 border-[#AD0102] rounded-2xl bg-white p-3.5 text-xs font-bold text-[#AD0102] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#AD0102] text-white font-bold text-sm uppercase tracking-widest py-4 rounded-full border-2 border-black shadow-[4px_4px_0px_#000000] hover:bg-black transition-colors disabled:opacity-50"
                >
                  {submitting ? 'SEALING YOUR LETTER...' : 'SEAL & SEND'}
                </button>
              </form>
            </div>
          </section>
        )}

        {/* ================= GENERATED DIGITAL LETTER ================= */}
        {page === 'generated' && generatedLetter && (
          <section className="py-12 sm:py-16 px-4 sm:px-6">
            <div className="max-w-xl mx-auto">
              <div className="text-center mb-8 flex flex-col items-center">
                <EditorialBrandStamp className="mb-5" />
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
                  Your letter has found its place.
                </h1>
                <p className="text-sm sm:text-base text-black/75">
                  Save a copy of your digital note below or listen to the attached soundtrack.
                </p>
              </div>

              {/* Digital Stationery Sheet Preview */}
              <div className="border-2 border-black rounded-3xl overflow-hidden bg-white p-6 sm:p-9 shadow-[8px_8px_0px_#000000] relative mb-8">
                <div className="h-2.5 bg-[#AD0102] -mx-6 -mt-6 sm:-mx-9 sm:-mt-9 mb-7" />

                <div className="flex items-center justify-between gap-2 pb-4 border-b border-black mb-6">
                  <span className="bg-[#AD0102] text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                    {generatedLetter.category}
                  </span>
                  <span className="text-xs font-medium text-black/70">
                    {formatDate(generatedLetter.createdAt)}
                  </span>
                </div>

                <div className="text-base sm:text-lg leading-relaxed whitespace-pre-line mb-7">
                  {generatedLetter.content}
                </div>

                {generatedLetter.songTitle && (
                  <div className="mb-6">
                    <SpotifySongCard letter={generatedLetter} />
                  </div>
                )}

                {/* Single-sentence footer */}
                <div className="pt-3 border-t border-black/15 text-center">
                  <span className="text-xs sm:text-sm font-bold tracking-tight text-black">
                    we're not merely strangers.
                  </span>
                </div>
              </div>

              {/* Download & Action Buttons (iOS Share Sheet + Desktop Download compatible) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                <button
                  type="button"
                  onClick={() =>
                    exportLetterToImage(generatedLetter, 'png', 'card', setIosSavePreview)
                  }
                  className="bg-[#AD0102] text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4 rounded-full border-2 border-black flex items-center justify-center gap-2 hover:bg-black transition-colors"
                >
                  <Download className="w-4 h-4" /> Save PNG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportLetterToImage(generatedLetter, 'jpg', 'card', setIosSavePreview)
                  }
                  className="bg-white text-black font-bold text-xs uppercase tracking-wider py-3.5 px-4 rounded-full border-2 border-black flex items-center justify-center gap-2 hover:bg-black hover:text-white transition-colors"
                >
                  <Download className="w-4 h-4" /> Save JPG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportLetterToImage(generatedLetter, 'png', 'story', setIosSavePreview)
                  }
                  className="bg-white text-black font-bold text-xs uppercase tracking-wider py-3.5 px-4 rounded-full border-2 border-black flex items-center justify-center gap-2 hover:bg-[#AD0102] hover:text-white transition-colors"
                >
                  <Share2 className="w-4 h-4" /> IG Story (1080p)
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setPage('write')}
                  className="flex-1 bg-black text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4 rounded-full border border-black hover:bg-[#AD0102] transition-colors"
                >
                  WRITE ANOTHER NOTE
                </button>
                <button
                  onClick={() => setPage('home')}
                  className="flex-1 bg-white text-black font-bold text-xs uppercase tracking-wider py-3.5 px-4 rounded-full border border-black hover:bg-black hover:text-white transition-colors"
                >
                  BACK TO HOME
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================= THE LETTER ARCHIVE ================= */}
        {page === 'archive' && (
          <section className="py-12 sm:py-16 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto">
              <div className="max-w-2xl mb-10">
                <span className="text-xs font-bold uppercase tracking-widest text-[#AD0102] block mb-2">
                  Public Collection
                </span>
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight mb-4">
                  THE LETTER ARCHIVE
                </h1>
                <p className="text-base text-black/80 leading-relaxed">{cms.archiveIntro}</p>
              </div>

              {/* Search, Filter & Sort Controls */}
              <div className="border-2 border-black rounded-3xl p-4 sm:p-6 mb-10 bg-white">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="md:col-span-2 relative">
                    <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-black/50" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search letters, song titles, or artists..."
                      className="w-full border border-black rounded-full pl-11 pr-4 py-2.5 text-sm outline-none focus:border-[#AD0102]"
                    />
                  </div>
                  <div>
                    <select
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                      className="w-full border border-black rounded-full px-4 py-2.5 text-sm font-bold outline-none bg-white"
                    >
                      <option value="newest">Sort: Newest First</option>
                      <option value="oldest">Sort: Oldest First</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {['All', ...cms.categories].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setVisibleCount(9);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-full border border-black transition-colors ${
                        selectedCategory === cat
                          ? 'bg-[#AD0102] text-white'
                          : 'bg-white text-black hover:bg-black hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cards Grid */}
              {loading ? (
                <div className="py-20 text-center text-sm font-bold uppercase tracking-widest">
                  Loading Archive...
                </div>
              ) : filteredArchiveLetters.length === 0 ? (
                <div className="border-2 border-black rounded-3xl p-12 text-center">
                  <p className="font-bold text-lg mb-2">No letters match your filter yet.</p>
                  <p className="text-sm text-black/70 mb-6">
                    Try clearing your search or write a new anonymous letter.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                    }}
                    className="border border-black rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredArchiveLetters.slice(0, visibleCount).map((letter) => (
                      <article
                        key={letter.id}
                        onClick={() => setActiveLetterModal(letter)}
                        className="border-2 border-black rounded-3xl bg-white p-6 flex flex-col justify-between cursor-pointer hover:-translate-y-1 transition-transform shadow-[6px_6px_0px_#000000] relative"
                      >
                        <div className="w-10 h-3 rounded-full bg-[#AD0102] absolute -top-1.5 left-7" />
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-4 pt-2">
                            <span className="bg-[#AD0102] text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                              {letter.category}
                            </span>
                            <span className="text-xs text-black/60 font-medium">
                              {formatDate(letter.createdAt)}
                            </span>
                          </div>
                          <p className="text-base leading-relaxed line-clamp-6 mb-6 whitespace-pre-line">
                            {letter.content}
                          </p>
                        </div>

                        {letter.songTitle ? (
                          <div className="border-t border-black pt-4 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {letter.albumArt ? (
                                <img
                                  src={letter.albumArt}
                                  alt={letter.songTitle}
                                  className="w-10 h-10 rounded-xl object-cover shrink-0 border border-black"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shrink-0">
                                  <Music className="w-4 h-4 text-[#AD0102]" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold truncate">{letter.songTitle}</p>
                                <p className="text-xs text-black/70 truncate">{letter.artistName}</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-bold uppercase text-[#AD0102] shrink-0">
                              Listen →
                            </span>
                          </div>
                        ) : (
                          <div className="border-t border-black/15 pt-3 flex items-center justify-between">
                            <span className="text-[11px] font-medium text-black/50">
                              we're not merely strangers.
                            </span>
                            <span className="text-[11px] font-bold uppercase text-[#AD0102]">
                              Read →
                            </span>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>

                  {visibleCount < filteredArchiveLetters.length && (
                    <div className="mt-12 text-center">
                      <button
                        onClick={() => setVisibleCount((prev) => prev + 9)}
                        className="bg-white text-black font-bold text-xs uppercase tracking-widest px-8 py-4 rounded-full border-2 border-black shadow-[4px_4px_0px_#000000] hover:bg-black hover:text-white transition-colors"
                      >
                        Load More Letters
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* ================= ADMIN LOGIN ================= */}
        {page === 'admin-login' && (
          <section className="py-16 px-4">
            <div className="max-w-md mx-auto border-2 border-black rounded-3xl bg-white p-8 shadow-[8px_8px_0px_#000000]">
              <div className="flex items-center gap-2 text-[#AD0102] mb-2">
                <Lock className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-widest">Restricted Access</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight mb-6">WNMS Admin CMS</h1>

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase mb-1.5">Username</label>
                  <input
                    type="text"
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value)}
                    placeholder="admin"
                    className="w-full border border-black rounded-xl px-3.5 py-2.5 text-sm outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase mb-1.5">Password</label>
                  <input
                    type="password"
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="••••••••"
                    className="w-full border border-black rounded-xl px-3.5 py-2.5 text-sm outline-none"
                    required
                  />
                </div>
                {adminLoginError && (
                  <p className="text-xs font-bold text-[#AD0102]">{adminLoginError}</p>
                )}
                <button
                  type="submit"
                  className="w-full bg-[#AD0102] text-white font-bold text-xs uppercase tracking-widest py-3.5 rounded-full border border-black hover:bg-black transition-colors"
                >
                  Enter Dashboard
                </button>
              </form>
            </div>
          </section>
        )}

        {/* ================= ADMIN CMS DASHBOARD ================= */}
        {page === 'admin' && isAdminAuth && (
          <section className="py-8 px-4 sm:px-6 max-w-7xl mx-auto">
            {cmsToast && (
              <div className="fixed bottom-6 right-6 z-50 bg-black text-white border-2 border-[#AD0102] rounded-full px-5 py-3 text-xs font-bold uppercase tracking-wider shadow-lg">
                {cmsToast}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-black pb-6 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#AD0102]">
                  {cms.domain} · Control Center
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  WNMS Content Management System
                </h1>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={publishCmsChanges}
                  className="bg-[#AD0102] text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full border border-black flex items-center gap-1.5 hover:bg-black"
                >
                  <Save className="w-3.5 h-3.5" /> Publish Site Changes
                </button>
                <button
                  onClick={handleAdminLogout}
                  className="bg-white text-black text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-full border border-black flex items-center gap-1.5 hover:bg-black hover:text-white"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </div>
            </div>

            {/* Admin Navigation Tabs */}
            <div className="flex flex-wrap gap-2 mb-8">
              {[
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'letters', label: 'Letter Moderation', icon: FileText },
                { id: 'archive-mgr', label: 'Archive & Featured', icon: Archive },
                { id: 'editor', label: 'Homepage & Content', icon: Edit3 },
                { id: 'categories', label: 'Categories', icon: Tag },
                { id: 'announcements', label: 'Announcements', icon: Megaphone },
                { id: 'accounts', label: 'Admin Accounts', icon: Users },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setAdminTab(tab.id)}
                    className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-full border border-black flex items-center gap-2 ${
                      adminTab === tab.id
                        ? 'bg-[#AD0102] text-white'
                        : 'bg-white text-black hover:bg-black hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB: OVERVIEW */}
            {adminTab === 'overview' && (
              <div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  <div className="border-2 border-black rounded-2xl p-5">
                    <span className="text-xs font-bold uppercase text-black/60">Total Submissions</span>
                    <p className="text-3xl font-bold mt-1">{letters.length}</p>
                  </div>
                  <div className="border-2 border-black rounded-2xl p-5">
                    <span className="text-xs font-bold uppercase text-[#AD0102]">Pending Review</span>
                    <p className="text-3xl font-bold mt-1">
                      {letters.filter((l) => l.status === 'pending').length}
                    </p>
                  </div>
                  <div className="border-2 border-black rounded-2xl p-5">
                    <span className="text-xs font-bold uppercase text-black/60">Approved Archive</span>
                    <p className="text-3xl font-bold mt-1">
                      {letters.filter((l) => l.status === 'approved').length}
                    </p>
                  </div>
                  <div className="border-2 border-black rounded-2xl p-5">
                    <span className="text-xs font-bold uppercase text-black/60">Rejected</span>
                    <p className="text-3xl font-bold mt-1">
                      {letters.filter((l) => l.status === 'rejected').length}
                    </p>
                  </div>
                </div>

                <h2 className="text-lg font-bold mb-4">Recent Submissions</h2>
                <div className="border-2 border-black rounded-2xl overflow-hidden divide-y divide-black">
                  {letters.slice(0, 6).map((l) => (
                    <div
                      key={l.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-black text-white">
                            {l.status}
                          </span>
                          <span className="text-xs font-bold text-[#AD0102]">{l.category}</span>
                          <span className="text-xs text-black/60">{formatDate(l.createdAt)}</span>
                        </div>
                        <p className="text-sm truncate">{l.content}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => updateLetterStatus(l.id, 'approved')}
                          className="px-3.5 py-1.5 text-xs font-bold uppercase rounded-full border border-black hover:bg-[#AD0102] hover:text-white"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => updateLetterStatus(l.id, 'rejected')}
                          className="px-3.5 py-1.5 text-xs font-bold uppercase rounded-full border border-black hover:bg-black hover:text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                  {letters.length === 0 && (
                    <p className="p-6 text-sm text-black/60">No letters submitted yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* TAB: LETTER MODERATION */}
            {adminTab === 'letters' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div className="flex flex-wrap gap-2">
                    {['all', 'pending', 'approved', 'rejected'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setAdminFilterStatus(st)}
                        className={`px-4 py-2 text-xs font-bold uppercase rounded-full border border-black ${
                          adminFilterStatus === st ? 'bg-black text-white' : 'bg-white text-black'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="Filter letters..."
                    className="border border-black rounded-full px-4 py-2 text-sm outline-none"
                  />
                </div>

                {selectedLetterIds.length > 0 && (
                  <div className="mb-4 p-3.5 border border-black rounded-2xl flex items-center justify-between">
                    <span className="text-xs font-bold">
                      {selectedLetterIds.length} letters selected
                    </span>
                    <button
                      onClick={() => {
                        selectedLetterIds.forEach((id) => {
                          const found = letters.find((x) => x.id === id);
                          if (found)
                            exportLetterToImage(found, 'png', 'card', setIosSavePreview);
                        });
                      }}
                      className="bg-[#AD0102] text-white text-xs font-bold uppercase px-4 py-2 rounded-full border border-black"
                    >
                      Bulk Download Selected (PNG)
                    </button>
                  </div>
                )}

                <div className="space-y-4">
                  {letters
                    .filter((l) => adminFilterStatus === 'all' || l.status === adminFilterStatus)
                    .filter(
                      (l) =>
                        !adminSearch.trim() ||
                        (l.content || '').toLowerCase().includes(adminSearch.toLowerCase()) ||
                        (l.songTitle || '').toLowerCase().includes(adminSearch.toLowerCase())
                    )
                    .map((letter) => (
                      <div key={letter.id} className="border-2 border-black rounded-2xl p-5 bg-white">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black mb-3">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={selectedLetterIds.includes(letter.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedLetterIds([...selectedLetterIds, letter.id]);
                                } else {
                                  setSelectedLetterIds(
                                    selectedLetterIds.filter((id) => id !== letter.id)
                                  );
                                }
                              }}
                              className="accent-[#AD0102]"
                            />
                            <span
                              className={`text-[11px] font-bold uppercase px-3 py-0.5 rounded-full ${
                                letter.status === 'approved'
                                  ? 'bg-black text-white'
                                  : letter.status === 'pending'
                                  ? 'bg-[#AD0102] text-white'
                                  : 'border border-black text-black'
                              }`}
                            >
                              {letter.status}
                            </span>
                            <span className="text-xs font-bold uppercase">{letter.category}</span>
                            <span className="text-xs text-black/60">
                              {formatDate(letter.createdAt)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => updateLetterStatus(letter.id, 'approved')}
                              className="px-3 py-1 text-xs font-bold uppercase rounded-full border border-black hover:bg-[#AD0102] hover:text-white"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updateLetterStatus(letter.id, 'rejected')}
                              className="px-3 py-1 text-xs font-bold uppercase rounded-full border border-black hover:bg-black hover:text-white"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => setEditingLetter(letter)}
                              className="px-3 py-1 text-xs font-bold uppercase rounded-full border border-black"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() =>
                                exportLetterToImage(letter, 'png', 'card', setIosSavePreview)
                              }
                              className="px-3 py-1 text-xs font-bold uppercase rounded-full border border-black"
                            >
                              PNG
                            </button>
                            <button
                              onClick={() => deleteLetterRecord(letter.id)}
                              className="px-3 py-1 text-xs font-bold uppercase rounded-full border border-[#AD0102] text-[#AD0102] hover:bg-[#AD0102] hover:text-white"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <p className="text-sm whitespace-pre-line mb-3">{letter.content}</p>
                        {letter.songTitle && (
                          <p className="text-xs font-bold text-black/80">
                            Song: {letter.songTitle} — {letter.artistName}
                          </p>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* TAB: ARCHIVE & FEATURED */}
            {adminTab === 'archive-mgr' && (
              <div className="space-y-4">
                <p className="text-sm text-black/75 mb-4">
                  Manage public letters, toggle homepage Featured placement, or unpublish from the
                  archive.
                </p>
                {approvedLetters.map((letter) => (
                  <div
                    key={letter.id}
                    className="border-2 border-black rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {letter.featured && (
                          <span className="bg-[#AD0102] text-white text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                            Featured on Home
                          </span>
                        )}
                        <span className="text-xs font-bold">{letter.category}</span>
                      </div>
                      <p className="text-sm truncate">{letter.content}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleLetterFeatured(letter)}
                        className="px-3.5 py-1.5 text-xs font-bold uppercase rounded-full border border-black hover:bg-[#AD0102] hover:text-white"
                      >
                        {letter.featured ? 'Unfeature' : 'Feature'}
                      </button>
                      <button
                        onClick={() => updateLetterStatus(letter.id, 'pending')}
                        className="px-3.5 py-1.5 text-xs font-bold uppercase rounded-full border border-black hover:bg-black hover:text-white"
                      >
                        Hide from Public
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: HOMEPAGE & CONTENT EDITOR */}
            {adminTab === 'editor' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-5 border-2 border-black rounded-3xl p-6">
                  <h2 className="text-lg font-bold border-b border-black pb-2">
                    Edit Website Copy & Appearance
                  </h2>

                  {[
                    { key: 'siteTitle', label: 'Website Title' },
                    { key: 'domain', label: 'Primary Domain' },
                    { key: 'tagline', label: 'Main Tagline' },
                    { key: 'primaryButtonLabel', label: 'Primary Button Text' },
                    { key: 'secondaryButtonLabel', label: 'Secondary Button Text' },
                    { key: 'introTitle', label: 'Introduction Heading' },
                    { key: 'introReminder', label: 'Introduction Highlight Quote' },
                    { key: 'featuredSectionTitle', label: 'Featured Section Title' },
                    { key: 'closingTitle', label: 'Closing CTA Heading' },
                    { key: 'instagramHandle', label: 'Instagram Username' },
                    { key: 'instagramUrl', label: 'Instagram Profile URL' },
                    { key: 'footerCopyright', label: 'Footer Copyright' },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="block text-xs font-bold uppercase mb-1">{field.label}</label>
                      <input
                        type="text"
                        value={draftCms[field.key] || ''}
                        onChange={(e) =>
                          setDraftCms({ ...draftCms, [field.key]: e.target.value })
                        }
                        className="w-full border border-black rounded-xl px-3.5 py-2 text-sm outline-none"
                      />
                    </div>
                  ))}

                  {[
                    { key: 'heroDescription', label: 'Hero Supporting Description' },
                    { key: 'introBody', label: 'Introduction Body' },
                    { key: 'writeInstructions', label: 'Write a Note Instructions' },
                    { key: 'privacyNotice', label: 'Privacy & Moderation Notice' },
                    { key: 'archiveIntro', label: 'Archive Page Introduction' },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="block text-xs font-bold uppercase mb-1">{field.label}</label>
                      <textarea
                        rows={3}
                        value={draftCms[field.key] || ''}
                        onChange={(e) =>
                          setDraftCms({ ...draftCms, [field.key]: e.target.value })
                        }
                        className="w-full border border-black rounded-xl px-3.5 py-2 text-sm outline-none"
                      />
                    </div>
                  ))}

                  <div className="pt-2 space-y-2">
                    <p className="text-xs font-bold uppercase">Section Visibility</p>
                    {[
                      { key: 'showIntroSection', label: 'Show Introduction Section' },
                      { key: 'showFeaturedSection', label: 'Show Featured Letters Section' },
                      { key: 'showClosingSection', label: 'Show Closing CTA Section' },
                    ].map((toggle) => (
                      <label key={toggle.key} className="flex items-center gap-2 text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={!!draftCms[toggle.key]}
                          onChange={(e) =>
                            setDraftCms({ ...draftCms, [toggle.key]: e.target.checked })
                          }
                          className="accent-[#AD0102]"
                        />
                        {toggle.label}
                      </label>
                    ))}
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={publishCmsChanges}
                      className="bg-[#AD0102] text-white text-xs font-bold uppercase px-5 py-3 rounded-full border border-black"
                    >
                      Publish Changes Live
                    </button>
                    <button
                      onClick={() => setDraftCms(cms)}
                      className="bg-white text-black text-xs font-bold uppercase px-5 py-3 rounded-full border border-black"
                    >
                      Reset Draft
                    </button>
                  </div>
                </div>

                {/* Live Preview Box */}
                <div className="border-2 border-black rounded-3xl p-6 bg-white">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#AD0102] block mb-4">
                    Live Draft Preview
                  </span>
                  <div className="border border-black rounded-2xl p-6">
                    <h3 className="text-2xl font-bold mb-2">{draftCms.siteTitle}</h3>
                    <p className="text-lg font-bold text-[#AD0102] mb-3">“{draftCms.tagline}”</p>
                    <p className="text-sm text-black/80 mb-5">{draftCms.heroDescription}</p>
                    <div className="flex gap-2 mb-6">
                      <span className="bg-[#AD0102] text-white text-xs font-bold px-4 py-2 rounded-full">
                        {draftCms.primaryButtonLabel}
                      </span>
                      <span className="border border-black text-xs font-bold px-4 py-2 rounded-full">
                        {draftCms.secondaryButtonLabel}
                      </span>
                    </div>
                    <div className="border-t border-black pt-4">
                      <h4 className="font-bold text-base mb-1">{draftCms.introTitle}</h4>
                      <p className="text-xs text-black/75">{draftCms.introBody}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: CATEGORIES */}
            {adminTab === 'categories' && (
              <div className="max-w-xl border-2 border-black rounded-3xl p-6">
                <h2 className="text-lg font-bold mb-4">Manage Letter Categories</h2>
                <div className="flex gap-2 mb-6">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name..."
                    className="flex-1 border border-black rounded-full px-4 py-2 text-sm outline-none"
                  />
                  <button
                    onClick={() => {
                      if (!newCategoryName.trim()) return;
                      setDraftCms({
                        ...draftCms,
                        categories: [...draftCms.categories, newCategoryName.trim()],
                      });
                      setNewCategoryName('');
                    }}
                    className="bg-[#AD0102] text-white text-xs font-bold uppercase px-5 py-2 rounded-full border border-black"
                  >
                    Add
                  </button>
                </div>

                <div className="divide-y divide-black border border-black rounded-2xl overflow-hidden mb-4">
                  {draftCms.categories.map((cat, idx) => (
                    <div key={cat} className="p-3.5 flex items-center justify-between">
                      <span className="text-sm font-bold">{cat}</span>
                      <button
                        onClick={() =>
                          setDraftCms({
                            ...draftCms,
                            categories: draftCms.categories.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs font-bold text-[#AD0102] uppercase"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={publishCmsChanges}
                  className="bg-black text-white text-xs font-bold uppercase px-5 py-2.5 rounded-full"
                >
                  Save & Publish Categories
                </button>
              </div>
            )}

            {/* TAB: ANNOUNCEMENTS */}
            {adminTab === 'announcements' && (
              <div className="max-w-2xl border-2 border-black rounded-3xl p-6">
                <h2 className="text-lg font-bold mb-4">Homepage Announcements</h2>
                <div className="flex gap-2 mb-6">
                  <input
                    type="text"
                    value={newAnnouncement}
                    onChange={(e) => setNewAnnouncement(e.target.value)}
                    placeholder="Write a site-wide banner announcement..."
                    className="flex-1 border border-black rounded-full px-4 py-2 text-sm outline-none"
                  />
                  <button
                    onClick={async () => {
                      if (!db || !newAnnouncement.trim()) return;
                      await addDoc(collection(db, 'wnms_announcements'), {
                        text: newAnnouncement.trim(),
                        published: true,
                        createdAt: serverTimestamp(),
                      });
                      setNewAnnouncement('');
                      showToast('Announcement published.');
                    }}
                    className="bg-[#AD0102] text-white text-xs font-bold uppercase px-5 py-2 rounded-full border border-black"
                  >
                    Post
                  </button>
                </div>

                <div className="space-y-3">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="border border-black rounded-2xl p-3.5 flex items-center justify-between gap-4"
                    >
                      <p className="text-sm">{ann.text}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={async () => {
                            await updateDoc(doc(db, 'wnms_announcements', ann.id), {
                              published: !ann.published,
                            });
                          }}
                          className="text-xs font-bold uppercase px-3 py-1 rounded-full border border-black"
                        >
                          {ann.published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          onClick={async () => {
                            await deleteDoc(doc(db, 'wnms_announcements', ann.id));
                          }}
                          className="text-xs font-bold uppercase text-[#AD0102]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: ADMIN ACCOUNTS */}
            {adminTab === 'accounts' && (
              <div className="max-w-xl border-2 border-black rounded-3xl p-6">
                <h2 className="text-lg font-bold mb-4">Administrator Accounts</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-6">
                  <input
                    type="text"
                    value={newAdminUsername}
                    onChange={(e) => setNewAdminUsername(e.target.value)}
                    placeholder="New username"
                    className="border border-black rounded-xl px-3 py-2 text-sm outline-none"
                  />
                  <input
                    type="password"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Password"
                    className="border border-black rounded-xl px-3 py-2 text-sm outline-none"
                  />
                  <button
                    onClick={async () => {
                      if (!db || !newAdminUsername.trim() || !newAdminPassword) return;
                      await addDoc(collection(db, 'wnms_admins'), {
                        username: newAdminUsername.trim(),
                        password: newAdminPassword,
                      });
                      setNewAdminUsername('');
                      setNewAdminPassword('');
                      showToast('Admin account added.');
                    }}
                    className="bg-[#AD0102] text-white text-xs font-bold uppercase px-4 py-2 rounded-full border border-black"
                  >
                    Add Admin
                  </button>
                </div>

                <div className="divide-y divide-black border border-black rounded-2xl overflow-hidden">
                  <div className="p-3.5 flex items-center justify-between text-xs font-bold">
                    <span>admin (Primary System Account)</span>
                    <span className="text-black/60">Active</span>
                  </div>
                  {admins.map((a) => (
                    <div key={a.id} className="p-3.5 flex items-center justify-between text-xs font-bold">
                      <span>{a.username}</span>
                      <button
                        onClick={async () => {
                          await deleteDoc(doc(db, 'wnms_admins', a.id));
                        }}
                        className="text-[#AD0102] uppercase"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Letter Reader Modal with In-Web Audio Player */}
      {activeLetterModal && (
        <div
          onClick={() => setActiveLetterModal(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border-2 border-black rounded-3xl max-w-2xl w-full p-6 sm:p-10 relative shadow-[10px_10px_0px_#AD0102] my-8"
          >
            <button
              onClick={() => setActiveLetterModal(null)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full border border-black flex items-center justify-center hover:bg-black hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <span className="bg-[#AD0102] text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full">
                {activeLetterModal.category}
              </span>
              <span className="text-xs text-black/60 font-medium">
                {formatDate(activeLetterModal.createdAt)}
              </span>
            </div>

            <div className="text-base sm:text-lg leading-relaxed whitespace-pre-line mb-7 max-h-[45vh] overflow-y-auto pr-2">
              {activeLetterModal.content}
            </div>

            {activeLetterModal.songTitle && (
              <div className="mb-6">
                <SpotifySongCard letter={activeLetterModal} />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/15">
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    exportLetterToImage(activeLetterModal, 'png', 'card', setIosSavePreview)
                  }
                  className="bg-[#AD0102] text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-full border border-black flex items-center gap-2 hover:bg-black"
                >
                  <Download className="w-4 h-4" /> Save Card
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportLetterToImage(activeLetterModal, 'png', 'story', setIosSavePreview)
                  }
                  className="bg-white text-black text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-full border border-black flex items-center gap-2 hover:bg-black hover:text-white"
                >
                  <Share2 className="w-4 h-4" /> IG Story Card
                </button>
              </div>
              <span className="text-xs font-bold text-black/60">we're not merely strangers.</span>
            </div>
          </div>
        </div>
      )}

      {/* iOS Long-Press Image Save Fallback Modal (For Instagram/TikTok In-App Browsers) */}
      {iosSavePreview && (
        <div
          onClick={() => setIosSavePreview(null)}
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border-2 border-black rounded-3xl max-w-md w-full p-5 text-center relative my-6"
          >
            <button
              onClick={() => setIosSavePreview(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-black flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <p className="text-xs font-bold uppercase tracking-widest text-[#AD0102] mb-1">
              Save to iPhone Photos
            </p>
            <p className="text-xs text-black/75 mb-4">
              Press and hold the image below, then tap <strong>Save to Photos</strong>.
            </p>
            <img
              src={iosSavePreview.dataUrl}
              alt="WNMS Letter Card"
              className="w-full h-auto rounded-2xl border border-black mx-auto max-h-[65vh] object-contain"
            />
          </div>
        </div>
      )}

      {/* Edit Letter Modal in Admin */}
      {editingLetter && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-black rounded-3xl max-w-lg w-full p-6">
            <h3 className="text-lg font-bold mb-4">Edit Letter</h3>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Category</label>
                <select
                  value={editingLetter.category}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, category: e.target.value })
                  }
                  className="w-full border border-black rounded-xl px-3 py-2 text-sm"
                >
                  {cms.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Message</label>
                <textarea
                  rows={5}
                  value={editingLetter.content}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, content: e.target.value })
                  }
                  className="w-full border border-black rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={editingLetter.songTitle || ''}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, songTitle: e.target.value })
                  }
                  placeholder="Song title (optional)"
                  className="border border-black rounded-xl px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={editingLetter.artistName || ''}
                  onChange={(e) =>
                    setEditingLetter({ ...editingLetter, artistName: e.target.value })
                  }
                  placeholder="Artist name (optional)"
                  className="border border-black rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditingLetter(null)}
                className="px-4 py-2 text-xs font-bold uppercase rounded-full border border-black"
              >
                Cancel
              </button>
              <button
                onClick={saveEditedLetter}
                className="px-4 py-2 text-xs font-bold uppercase rounded-full bg-[#AD0102] text-white border border-black"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t-2 border-black bg-white py-10 px-4 sm:px-6 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="font-bold text-base tracking-tight">{cms.siteTitle}</p>
            <p className="text-xs font-bold text-[#AD0102] mt-0.5">“{cms.tagline}”</p>
          </div>

          <div className="flex items-center gap-6 text-xs font-bold">
            <a
              href={cms.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#AD0102] underline underline-offset-4"
            >
              Instagram: {cms.instagramHandle}
            </a>
            <button
              onClick={() => setPage(isAdminAuth ? 'admin' : 'admin-login')}
              className="text-black/60 hover:text-[#AD0102]"
            >
              Admin CMS
            </button>
          </div>
        </div>
        <div className="max-w-6xl mx-auto mt-6 pt-6 border-t border-black/15 text-center sm:text-left">
          <p className="text-[11px] text-black/60">{cms.footerCopyright}</p>
        </div>
      </footer>
    </div>
  );
}
