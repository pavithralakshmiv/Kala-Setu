import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MessageCircle, Megaphone, Trash2, Pin, ImagePlus, Send, Users } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Avatar, CraftArt } from '../../components/Art'
import { Badge, Empty, ErrorState, ImagePicker, Skeleton, Tabs, Field } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { addComment, createPost, toggleLike } from '../../services/api'
import { postSchema } from '../../lib/validation'
import { timeAgo } from '../../lib/format'

const ROLE_TONE = { artisan: 'terracotta', ngo: 'green', admin: 'gold', customer: 'gray' }

function Composer({ onPosted }) {
  const { user, profile, role } = useAuth(); const { toast } = useUI()
  const [files, setFiles] = useState([]); const [kind, setKind] = useState('post'); const [open, setOpen] = useState(false)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(postSchema) })
  if (!user) return <div className="card-solid p-5 text-sm text-ink/65"><Link to="/login" state={{ from: '/community' }} className="link">Sign in</Link> to share a post, like and comment.</div>
  const canStory = ['artisan', 'ngo', 'admin'].includes(role)
  return (
    <form className="card-solid p-4 sm:p-5" noValidate onSubmit={handleSubmit(async (v) => { try { await createPost({ user, profile, role, kind, title: kind === 'story' ? v.title : null, body: v.body, file: files[0] }); toast.success(kind === 'story' ? 'Story published' : 'Posted'); reset(); setFiles([]); setOpen(false); onPosted() } catch (e) { toast.error(e) } })}>
      <div className="flex gap-3"><Avatar name={profile?.full_name || 'U'} url={profile?.avatar_url} size={42} />
        <div className="flex-1 space-y-3">
          {!open ? <button type="button" onClick={() => setOpen(true)} className="w-full rounded-full border border-sand-300 bg-white px-4 py-2.5 text-left text-sm text-ink/50">Share something about crafts…</button> : (<>
            {canStory && <div className="flex gap-2"><button type="button" className={`chip ${kind === 'post' ? 'chip-active' : ''}`} onClick={() => setKind('post')}>Post</button><button type="button" className={`chip ${kind === 'story' ? 'chip-active' : ''}`} onClick={() => setKind('story')}>Story</button></div>}
            {kind === 'story' && <Field placeholder="Story title" aria-label="Story title" error={errors.title} {...register('title')} />}
            <Field as="textarea" aria-label="Post text" placeholder={kind === 'story' ? 'Tell your story…' : 'What would you like to share?'} error={errors.body} {...register('body')} />
            <ImagePicker files={files} setFiles={setFiles} label="Photo" />
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary btn-sm" disabled={isSubmitting}><Send size={14} />Publish</button></div></>)}
        </div></div>
    </form>
  )
}

function PostCard({ post, liked, onChange }) {
  const { user, profile, role } = useAuth(); const { toast, confirm } = useUI()
  const [show, setShow] = useState(false); const [text, setText] = useState('')
  const comments = useAsync(() => (show ? db.list('post_comments', { eq: { post_id: post.id }, order: 'created_at' }) : Promise.resolve([])), [show, post.id, post.comment_count])
  const like = async () => { if (!user) return toast.info('Please sign in to like posts'); try { await toggleLike(post.id, user.id, liked); onChange() } catch (e) { toast.error(e) } }
  const send = async (e) => { e.preventDefault(); if (!user) return toast.info('Please sign in to comment'); if (!text.trim()) return; try { await addComment(post.id, user, profile, text); setText(''); onChange() } catch (er) { toast.error(er) } }
  const del = async () => { if (await confirm({ title: 'Delete this post?', message: 'This cannot be undone.', confirmText: 'Delete', danger: true })) { await db.remove('community_posts', post.id); onChange() } }
  const authorLink = post.author_role === 'artisan' ? `/artisans/${post.author_id}` : null
  return (
    <article className="card-solid overflow-hidden">
      <header className="flex items-center gap-3 p-4">
        <Avatar name={post.author_name} size={42} />
        <div className="min-w-0 flex-1">{authorLink ? <Link to={authorLink} className="font-semibold hover:text-terracotta">{post.author_name}</Link> : <p className="font-semibold">{post.author_name}</p>}<p className="text-xs text-ink/50">{timeAgo(post.created_at)}</p></div>
        <Badge tone={ROLE_TONE[post.author_role] || 'gray'} className="capitalize">{post.author_role}</Badge>
        {(user?.id === post.author_id || role === 'admin') && <button aria-label="Delete post" onClick={del} className="grid h-8 w-8 place-items-center rounded-full text-ink/40 hover:bg-red-50 hover:text-red-700"><Trash2 size={15} /></button>}
      </header>
      {post.title && <h2 className="px-4 pb-1 font-serif text-2xl font-semibold text-terracotta">{post.kind === 'story' ? <Link to={`/stories/${post.id}`}>{post.title}</Link> : post.title}</h2>}
      <p className="whitespace-pre-line px-4 pb-3 text-sm leading-relaxed text-ink/80">{post.body}</p>
      {(post.image_url || post.art) && <div className="aspect-[4/3] overflow-hidden">{post.image_url ? <img src={post.image_url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <CraftArt kind={post.art} seed={post.id} className="h-full w-full" />}</div>}
      <div className="flex items-center gap-5 px-4 py-3 text-sm">
        <button onClick={like} aria-pressed={liked} className={`inline-flex items-center gap-1.5 font-medium ${liked ? 'text-terracotta' : 'text-ink/60'}`}><Heart size={18} className={liked ? 'fill-terracotta' : ''} />{post.like_count}</button>
        <button onClick={() => setShow(!show)} aria-expanded={show} className="inline-flex items-center gap-1.5 font-medium text-ink/60"><MessageCircle size={18} />{post.comment_count}</button>
      </div>
      {show && <div className="space-y-3 border-t border-sand/60 bg-sand-50/60 p-4">
        {(comments.data || []).map((c) => <div key={c.id} className="flex gap-2 text-sm"><Avatar name={c.author_name} size={28} /><div className="rounded-2xl bg-white px-3 py-2"><span className="font-semibold">{c.author_name}</span> <span className="text-ink/75">{c.body}</span></div></div>)}
        <form onSubmit={send} className="flex gap-2"><input aria-label="Add a comment" maxLength={800} className="input !rounded-full" placeholder="Add a comment…" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn-primary !px-4" aria-label="Send comment"><Send size={15} /></button></form></div>}
    </article>
  )
}

export default function Community() {
  const { user } = useAuth(); const [tab, setTab] = useState('foryou')
  const res = useAsync(async () => {
    const [posts, anns, likes] = await Promise.all([db.list('community_posts', { eq: { status: 'visible' }, order: '-created_at' }), db.list('announcements', { order: '-created_at', limit: 5 }), user ? db.list('post_likes', { eq: { user_id: user.id } }) : Promise.resolve([])])
    return { posts, anns, liked: new Set(likes.map((l) => l.post_id)) }
  }, [user?.id])
  const posts = (res.data?.posts || []).filter((p) => tab === 'foryou' || (tab === 'artisans' ? p.author_role === 'artisan' : p.author_role === 'ngo'))
  const anns = [...(res.data?.anns || [])].sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
  return (
    <div className="container-x max-w-2xl py-6 md:py-10">
      <h1 className="font-serif text-4xl font-semibold text-terracotta">Community</h1>
      <Tabs value={tab} onChange={setTab} className="my-4" tabs={[{ value: 'foryou', label: 'For You' }, { value: 'artisans', label: 'Artisans' }, { value: 'ngos', label: 'NGOs' }]} />
      {anns.length > 0 && <div className="mb-5 space-y-2" aria-label="Announcements">{anns.slice(0, 2).map((a) => <div key={a.id} className="rounded-2xl border border-gold/40 bg-gold-50 p-4"><p className="flex items-center gap-2 text-sm font-semibold text-terracotta">{a.is_pinned ? <Pin size={14} /> : <Megaphone size={14} />}{a.title}</p><p className="mt-1 text-sm text-ink/70">{a.body}</p></div>)}</div>}
      <div className="space-y-5">
        <Composer onPosted={res.reload} />
        {res.error ? <ErrorState error={res.error} retry={res.reload} /> : res.loading ? <Skeleton className="h-48" /> : posts.length === 0 ? <Empty icon={Users} title="No posts here yet" text="Be the first to share something." /> : posts.map((p) => <PostCard key={p.id} post={p} liked={res.data.liked.has(p.id)} onChange={res.reload} />)}
      </div>
    </div>
  )
}
