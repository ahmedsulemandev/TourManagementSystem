import { useEffect, useMemo, useState } from 'react';
import { LoaderCircle, MessageSquareText, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicHeader from '../components/PublicHeader';
import { getErrorMessage, getTours } from '../services/publicService';
import { getMyReviews, submitCustomerReview } from '../services/customerReviewService';

const dateLabel = (value) => {
  if (!value) return 'Date not recorded';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function MyReviewsPage() {
  const [tours, setTours] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedTourId, setSelectedTourId] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pageLoadError, setPageLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([getTours(), getMyReviews()])
      .then(([tourRows, reviewRows]) => {
        if (!active) return;
        setTours(tourRows);
        setReviews(reviewRows);
        setPageLoadError('');
      })
      .catch((requestError) => { if (active) setPageLoadError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const retry = () => { setLoading(true); setReload((value) => value + 1); };

  const alreadyReviewed = useMemo(
    () => Boolean(selectedTourId) && reviews.some((review) => String(review.tourId) === selectedTourId),
    [reviews, selectedTourId]
  );

  function onTourChange(value) {
    setSelectedTourId(value);
    setConfirmDuplicate(false);
    setFormError('');
    setSuccess('');
  }

  async function submitReview(confirmed = false) {
    setFormError('');
    setSubmitError('');
    setSuccess('');
    if (!selectedTourId) { setFormError('Choose a tour to review.'); return; }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) { setFormError('Select a rating from 1 to 5 stars.'); return; }
    const cleanComment = comment.trim();
    if (!cleanComment || [...cleanComment].length > 2000) { setFormError('Write a comment of 1 to 2,000 characters.'); return; }
    if (alreadyReviewed && !confirmed) { setConfirmDuplicate(true); return; }

    setSubmitting(true);
    try {
      const result = await submitCustomerReview({
        tourId: Number(selectedTourId), rating, comment: cleanComment, confirmDuplicate: confirmed
      });
      setReviews((current) => [result.review, ...current]);
      setComment('');
      setRating(0);
      setConfirmDuplicate(false);
      setSuccess(result.message || 'Your review was submitted.');
    } catch (requestError) {
      if (requestError.response?.data?.code === 'DUPLICATE_REVIEW') setConfirmDuplicate(true);
      else setSubmitError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await submitReview(false);
  }

  return <main className="my-reviews-page">
    <PublicHeader />
    <div className="my-reviews-wrap">
      <header className="my-reviews-heading">
        <p className="section-kicker"><span /> YOUR MOUNTAINMATE ACCOUNT</p>
        <h1>Travel notes.</h1>
        <p>Share a thoughtful reflection on a tour and revisit the reviews you have written.</p>
      </header>

      {loading ? <div className="my-reviews-state" aria-live="polite"><LoaderCircle size={20} /> Loading tours and your reviews…</div> : pageLoadError ? (
        <div className="section-message my-reviews-error" role="alert"><p>{pageLoadError}</p><button type="button" onClick={retry}>Try again</button></div>
      ) : <>
        {success && <div className="my-reviews-success" role="status">{success}</div>}
        <section className="my-review-compose" aria-labelledby="review-compose-title">
          <div className="my-review-compose__intro"><p className="section-kicker"><span /> A NOTE FROM YOUR JOURNEY</p><h2 id="review-compose-title">Write a review.</h2><p>You can review a tour without a booking. Your review is linked to your account.</p></div>
          <form className="my-review-form" onSubmit={handleSubmit} noValidate>
            <label className="my-review-tour-field"><span>Tour</span><select value={selectedTourId} onChange={(event) => onTourChange(event.target.value)} required><option value="">Select a tour</option>{tours.map((tour) => <option key={tour.tourId} value={tour.tourId}>{tour.tourName}</option>)}</select></label>
            {alreadyReviewed && <p className="my-review-duplicate-warning" role="status">You have already reviewed this tour. You can submit another review after confirming below.</p>}
            <fieldset className="my-review-rating-field"><legend>Your rating</legend><div role="radiogroup" aria-label="Rating from 1 to 5 stars">{[1, 2, 3, 4, 5].map((value) => <button key={value} className={value <= rating ? 'is-selected' : ''} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`} onClick={() => { setRating(value); setFormError(''); setSuccess(''); }}><Star size={24} fill={value <= rating ? 'currentColor' : 'none'} /></button>)}</div><span className="my-review-rating-label">{rating ? `${rating} ${rating === 1 ? 'star' : 'stars'}` : 'Select 1–5 stars'}</span></fieldset>
            <label className="my-review-comment-field"><span>Your comment</span><textarea rows="5" maxLength={2000} value={comment} onChange={(event) => { setComment(event.target.value); setFormError(''); setSuccess(''); }} placeholder="What made this journey memorable?" required /><small>{[...comment].length} / 2,000 characters</small></label>
            {formError && <p className="my-review-form-error" role="alert">{formError}</p>}
            {submitError && <p className="my-review-form-error" role="alert">{submitError}</p>}
            <button className="button-primary my-review-submit" type="submit" disabled={submitting}>{submitting ? <><LoaderCircle size={16} /> Submitting…</> : <><MessageSquareText size={16} /> Submit review</>}</button>
          </form>
          {confirmDuplicate && <section className="my-review-confirm" role="alertdialog" aria-labelledby="duplicate-review-title" aria-describedby="duplicate-review-description"><div><p className="section-kicker"><span /> EXISTING REVIEW</p><h3 id="duplicate-review-title">Submit another review?</h3><p id="duplicate-review-description">You have already reviewed this tour. This will add a separate review to your history.</p></div><div><button type="button" className="my-review-confirm__cancel" onClick={() => setConfirmDuplicate(false)} disabled={submitting}>Go back</button><button type="button" className="button-primary" onClick={() => submitReview(true)} disabled={submitting}>{submitting ? 'Submitting…' : 'Confirm another review'}</button></div></section>}
        </section>

        <section className="my-reviews-list-section" aria-labelledby="my-reviews-list-title">
          <header><div><p className="section-kicker"><span /> YOUR CONTRIBUTIONS</p><h2 id="my-reviews-list-title">Your reviews.</h2></div><span>{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span></header>
          {reviews.length === 0 ? <div className="my-reviews-empty">Your submitted reviews will appear here.</div> : <div className="my-reviews-list">{reviews.map((review) => <article className="my-review-card" key={review.reviewId}>
            <div className="my-review-card__top"><div><span className="my-review-card__eyebrow">REVIEW #{review.reviewId}</span><h3>{review.tourName}</h3></div><span className="my-review-card__rating" aria-label={review.rating == null ? 'Rating not recorded' : `${review.rating} out of 5 stars`}>{review.rating == null ? 'Not rated' : <>{Array.from({ length: review.rating }, (_, index) => <Star key={index} size={13} fill="currentColor" />)}<strong>{review.rating}/5</strong></>}</span></div>
            <p className="my-review-card__comment">{review.comment}</p><time dateTime={review.reviewDate || undefined}>{dateLabel(review.reviewDate)}</time>
          </article>)}</div>}
        </section>
      </>}
    </div>
    <footer className="public-footer"><Link className="public-footer__brand" to="/">Mountain<span>Mate</span></Link><span>Thoughtful journeys across Pakistan.</span><Link to="/my-bookings">My bookings ↑</Link></footer>
  </main>;
}
