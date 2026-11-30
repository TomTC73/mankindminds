import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Footer from "./Footer";
import SiteHeader from "./SiteHeader";
import { useAccount } from "./AccountContext";
import { API_URL, resolveCreatorImageUrl } from "./apiConfig";
import { matchesCategory } from "./creativeCategories";
import DiscoveryAd, { discoveryAdsEnabled } from "./DiscoveryAd";
import "./Discovery.css";

const imageKey = (image) => `${image.accountId}:${image.imageId}`;
const CATEGORIES = { art: "Art", writing: "Writing", videos: "Videos", tattoos: "Tattoos" };
const creatorPath = (image) => image.legacy
  ? `/creators/${encodeURIComponent(image.creatorSlug)}`
  : `/members/${encodeURIComponent(image.accountId)}`;

function sampleColours(image) {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 24;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Colour analysis is not supported by this browser.");
  context.drawImage(image, 0, 0, 24, 24);
  const pixels = context.getImageData(0, 0, 24, 24).data;
  const colours = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 128) colours.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
  }
  return colours;
}

function matchesColour(colours, hex) {
  const target = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  return colours.some((colour) =>
    Math.sqrt(colour.reduce((sum, channel, index) => sum + (channel - target[index]) ** 2, 0)) < 100);
}

async function loadTextWork(image) {
  const response = await fetch(resolveCreatorImageUrl(image.imageUrl));
  if (!response.ok) throw new Error(`Work request failed (${response.status}).`);
  if (response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "text/plain") {
    throw new Error("The work is not a readable text file.");
  }
  return response.text();
}

function loadColours(image) {
  if (image.mediaType === "text" || image.mediaType === "video") return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const element = new Image();
    element.crossOrigin = "anonymous";
    element.onload = () => {
      try { resolve(sampleColours(element)); } catch (error) { reject(error); }
    };
    element.onerror = () => {
      loadTextWork(image).then(() => resolve(null), reject);
    };
    element.src = resolveCreatorImageUrl(image.imageUrl);
  });
}

export default function Discovery() {
  const { account, loading: accountLoading, previewOnly, request } = useAccount();
  const [searchParams, setSearchParams] = useSearchParams();
  const [images, setImages] = useState([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [failedImages, setFailedImages] = useState({});
  const [textWorks, setTextWorks] = useState({});
  const [boards, setBoards] = useState([]);
  const [boardId, setBoardId] = useState("");
  const [boardName, setBoardName] = useState("");
  const [boardError, setBoardError] = useState("");
  const [boardBusy, setBoardBusy] = useState(false);
  const [boardsLoading, setBoardsLoading] = useState(false);
  const [saveImage, setSaveImage] = useState(null);
  const view = searchParams.get("view") === "boards" ? "board" : "discover";
  const requestedCategory = searchParams.get("category");
  const category = Object.hasOwn(CATEGORIES, requestedCategory) ? requestedCategory : "";
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const categoryControl = useRef(null);
  const discoverButton = useRef(null);
  const saveDialog = useRef(null);
  const [query, setQuery] = useState("");
  const [colour, setColour] = useState("");
  const [colourResults, setColourResults] = useState({});
  const [colourLoading, setColourLoading] = useState(false);
  const [colourErrors, setColourErrors] = useState(0);
  const [visibleCount, setVisibleCount] = useState(48);
  const activeBoard = boards.find((board) => board.id === boardId);

  const matching = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return images.filter((image) => {
      const searchable = [image.creatorName, image.category, image.description, image.bio, ...image.tags]
        .join(" ").toLowerCase();
      return words.every((word) => searchable.includes(word))
        && (view === "board" ? activeBoard?.items.includes(imageKey(image))
          : (!image.legacy || category === "tattoos")
            && (!category || (category === "videos" && image.mediaType === "video")
              || (category === "writing" && image.mediaType === "text")
              || matchesCategory(image.category, category)));
    });
  }, [images, query, view, activeBoard, category]);

  useEffect(() => {
    if (!categoriesOpen) return undefined;
    const closeOutside = (event) => {
      if (!categoryControl.current?.contains(event.target)) setCategoriesOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setCategoriesOpen(false);
        discoverButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [categoriesOpen]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Discover Human Creativity | Mankind Minds";
    return () => { document.title = previousTitle; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/discovery/images`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Discovery request failed (${response.status}).`);
        return response.json();
      })
      .then(setImages)
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Could not load discovery photos:", error);
          setFeedError("Photos could not be loaded. Please refresh to try again.");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setFeedLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let active = true;
    setBoards([]);
    setBoardId("");
    setBoardError("");
    if (!account || previewOnly) {
      setBoardsLoading(false);
      setSaveImage(null);
      return () => { active = false; };
    }
    setBoardsLoading(true);
    request("/discovery/boards")
      .then((result) => {
        if (active) {
          setBoards(result);
          setBoardId(result[0]?.id || "");
        }
      })
      .catch((error) => { if (active) setBoardError(error.message); })
      .finally(() => { if (active) setBoardsLoading(false); });
    return () => { active = false; };
  }, [account?.id, previewOnly, request]);

  useEffect(() => {
    const dialog = saveDialog.current;
    if (saveImage && !dialog.open) dialog.showModal();
    else if (!saveImage && dialog.open) dialog.close();
  }, [saveImage]);

  useEffect(() => {
    if (!saveImage) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && saveDialog.current.open) {
        event.preventDefault();
        saveDialog.current.close();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [saveImage]);

  useEffect(() => {
    if (!colour || !matching.length) {
      setColourLoading(false);
      setColourErrors(0);
      return undefined;
    }
    let active = true;
    let index = 0;
    let failures = 0;
    const results = {};
    setColourResults({});
    setColourErrors(0);
    setColourLoading(true);
    async function worker() {
      while (active && index < matching.length) {
        const image = matching[index++];
        try {
          const colours = await loadColours(image);
          results[imageKey(image)] = colours !== null && matchesColour(colours, colour);
        } catch (error) {
          console.error("Could not analyse photo colours:", error);
          failures += 1;
        }
      }
    }
    Promise.all(Array.from({ length: Math.min(6, matching.length) }, worker)).then(() => {
      if (active) {
        setColourResults(results);
        setColourErrors(failures);
        setColourLoading(false);
      }
    });
    return () => { active = false; };
  }, [colour, matching]);

  useEffect(() => { setVisibleCount(48); }, [query, colour, boardId, view, category]);

  const filtered = useMemo(() => matching.filter((image) => !colour || colourResults[imageKey(image)]),
    [matching, colour, colourResults]);
  const imageKeys = useMemo(() => new Set(images.map(imageKey)), [images]);
  const unavailable = activeBoard?.items.filter((item) => !imageKeys.has(item)) || [];

  function setView(nextView) {
    setCategoriesOpen(false);
    setSearchParams((previous) => {
      const params = new URLSearchParams(previous);
      if (nextView === "board") params.set("view", "boards");
      else params.delete("view");
      return params;
    });
  }

  function chooseCategory(nextCategory) {
    setSearchParams((previous) => {
      const params = new URLSearchParams(previous);
      params.delete("view");
      if (nextCategory) params.set("category", nextCategory);
      else params.delete("category");
      return params;
    });
    setCategoriesOpen(false);
    discoverButton.current?.focus();
  }

  async function changeBoards(path, method, body) {
    setBoardBusy(true);
    setBoardError("");
    try {
      const result = await request(path, { method, ...(body ? { body: JSON.stringify(body) } : {}) });
      setBoards(result);
      return result;
    } catch (error) {
      setBoardError(error.message);
      return null;
    } finally {
      setBoardBusy(false);
    }
  }

  async function createBoard(event) {
    event.preventDefault();
    const result = await changeBoards("/discovery/boards", "POST", { name: boardName });
    if (result) {
      setBoardId(result[result.length - 1].id);
      setBoardName("");
      setView("board");
    }
  }

  async function toggleSave(targetBoardId, ownerId, imageId, saved) {
    await changeBoards(`/discovery/boards/${encodeURIComponent(targetBoardId)}/images`,
      saved ? "DELETE" : "PUT", { accountId: ownerId, imageId });
  }

  async function handleWorkError(image) {
    try {
      const text = await loadTextWork(image);
      setTextWorks((previous) => ({ ...previous, [imageKey(image)]: text }));
    } catch (error) {
      console.error("Could not load discovery work:", image.imageUrl, error);
      setFailedImages((previous) => ({ ...previous, [imageKey(image)]: true }));
    }
  }

  async function deleteBoard() {
    if (!activeBoard || !window.confirm(`Delete "${activeBoard.name}"?`)) return;
    const result = await changeBoards(`/discovery/boards/${encodeURIComponent(activeBoard.id)}`, "DELETE");
    if (result) setBoardId(result[0]?.id || "");
  }

  return (
    <div className="discovery-page">
      <SiteHeader />
      <main>
        <section className="discovery-intro" aria-labelledby="discovery-title">
          <div className="discovery-intro-heading">
            <p className="discovery-eyebrow">THE MANKIND MINDS COLLECTION</p>
            <h1 id="discovery-title">Work made by people.</h1>
          </div>
          <div className="discovery-intro-aside">
            <p>Explore work from creators reviewed through our AI-free verification process. Save references and find ideas for your own projects.</p>
            <Link className="discovery-upload" to={account || accountLoading ? "/account" : "/account?signup=personal"}>Share your work <span aria-hidden="true">→</span></Link>
          </div>
        </section>

        <section className="discovery-content" aria-label="Discover creative work">
          <div className="discovery-toolbar">
            <div className="discovery-tabs" aria-label="Choose view">
              <div className="discovery-category-control" ref={categoryControl}>
                <button ref={discoverButton} type="button" className={view === "discover" ? "active" : ""} aria-pressed={view === "discover"} aria-expanded={categoriesOpen} aria-controls="discovery-categories" onClick={() => {
                  if (view !== "discover") setView("discover");
                  setCategoriesOpen((open) => view === "discover" ? !open : true);
                }}>Discover</button>
                {categoriesOpen && (
                  <div className="discovery-category-menu" id="discovery-categories" aria-label="Discover categories">
                    <button type="button" aria-pressed={!category} onClick={() => chooseCategory("")}>All work</button>
                    {Object.entries(CATEGORIES).map(([key, label]) => (
                      <button key={key} type="button" aria-pressed={category === key} onClick={() => chooseCategory(key)}>{label}</button>
                    ))}
                  </div>
                )}
              </div>
              <button type="button" className={view === "board" ? "active" : ""} aria-pressed={view === "board"} onClick={() => setView("board")}>My boards</button>
            </div>
            <label className="discovery-search">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 4 4" /></svg>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tags, artists and ideas" aria-label="Search tags, artists and ideas" />
            </label>
            <div className="discovery-colour">
              <label htmlFor="discovery-colour">Colour</label>
              <input id="discovery-colour" type="color" value={colour || "#b78b6a"} onChange={(event) => setColour(event.target.value)} />
              {colour && <button type="button" onClick={() => setColour("")}>Clear</button>}
            </div>
          </div>
          <div className="discovery-feed-heading">
            <div>
              <h2>{view === "board" ? "Your boards" : category ? CATEGORIES[category] : "Explore the collection"}</h2>
              <p>{view === "board" ? "Keep the work you want to come back to." : "Search by tag or creator, or explore by colour."}</p>
            </div>
            {!feedLoading && !feedError && !colourLoading && <span>{filtered.length} {filtered.length === 1 ? "work" : "works"}</span>}
          </div>

          {view === "board" && (
            <div className="discovery-board-panel">
              {accountLoading ? <p role="status">Loading your account…</p> : !account ? (
                <p><Link to="/account?signup=personal&next=%2F%3Fview%3Dboards">Sign in or create an account</Link> to make private boards and save photos.</p>
              ) : previewOnly ? (
                <p>Boards are unavailable in the read-only sample profile. Sign in to a real account to save photos.</p>
              ) : (
                <>
                  <div className="discovery-board-panel-heading">
                    <div>
                      <span className="discovery-board-kicker">YOUR COLLECTION</span>
                      <h3>Make space for inspiration.</h3>
                      <p>Collect the work you love, in a place that's just yours.</p>
                    </div>
                    <span className="discovery-board-private">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
                      Private boards
                    </span>
                  </div>
                  <div className="discovery-board-controls">
                    {boards.length > 0 && (
                      <div className="discovery-board-select">
                        <label>Board
                          <select value={boardId} onChange={(event) => setBoardId(event.target.value)}>
                            {boards.map((board) => <option key={board.id} value={board.id}>{board.name}</option>)}
                          </select>
                        </label>
                        <button className="discovery-board-delete" type="button" disabled={boardBusy} onClick={deleteBoard}>Delete board</button>
                      </div>
                    )}
                    <form className="discovery-board-create" onSubmit={createBoard}>
                      <label htmlFor="board-name">Create a new board</label>
                      <div>
                        <input id="board-name" value={boardName} maxLength={60} onChange={(event) => setBoardName(event.target.value)} placeholder="Give your board a name" required />
                        <button type="submit" disabled={boardBusy}><span aria-hidden="true">+</span> Create</button>
                      </div>
                    </form>
                  </div>
                  {!feedLoading && !feedError && unavailable.map((key) => {
                    const [ownerId, imageId] = key.split(":");
                    return <p key={key}>A saved photo is no longer available. <button type="button" disabled={boardBusy} onClick={() => toggleSave(activeBoard.id, ownerId, imageId, true)}>Remove</button></p>;
                  })}
                </>
              )}
            </div>
          )}
          {boardError && <p className="discovery-error" role="alert">{boardError}</p>}
          {feedError && <p className="discovery-error" role="alert">{feedError}</p>}
          {matching.some((image) => failedImages[imageKey(image)]) && <p className="discovery-error" role="alert">Some works could not be loaded. Please try again later.</p>}
          {feedLoading && <p className="discovery-status" role="status">Loading creative work…</p>}
          {colourLoading && <p className="discovery-status" role="status">Finding matching colours…</p>}
          {!colourLoading && colourErrors > 0 && <p className="discovery-error" role="alert">Colour could not be checked for {colourErrors} photo(s); they are excluded from this filter.</p>}
          {!feedLoading && !feedError && !colourLoading && filtered.length === 0 && (view !== "board" || (account && !previewOnly)) && (
            <div className={`discovery-empty${view === "board" ? " discovery-board-empty" : ""}`}>
              <h2>{view === "board" ? (query || colour ? "No matching work." : "A little space for big ideas.") : "No photos found."}</h2>
              <p>{view === "board" ? (query || colour ? "Try a different search or colour to find saved work." : boards.length ? "When something catches your eye, save it here for later." : "Create a board above, then save work you love from Discover.") : "Try another search or colour, or be one of the first creators to share your work."}</p>
              {view === "board" && !query && !colour && <button type="button" onClick={() => setView("discover")}>Explore work <span aria-hidden="true">→</span></button>}
            </div>
          )}
          {!colourLoading && (
            <div className="discovery-grid">
              {filtered.slice(0, visibleCount).flatMap((image, index) => {
                const savedAnywhere = boards.some((board) => board.items.includes(imageKey(image)));
                const text = textWorks[imageKey(image)];
                const card = (
                  <article className="discovery-card" key={imageKey(image)}>
                    {image.mediaType === "video" ? (
                      <video className="discovery-video" src={resolveCreatorImageUrl(image.imageUrl)} controls preload="metadata" playsInline aria-label={`Video by ${image.creatorName || "a creator"}`}
                        onError={() => {
                          console.error("Could not load discovery video:", image.imageUrl);
                          setFailedImages((previous) => ({ ...previous, [imageKey(image)]: true }));
                        }} />
                    ) : text !== undefined ? (
                      <a className="discovery-text-work" href={resolveCreatorImageUrl(image.imageUrl)} target="_blank" rel="noopener noreferrer" aria-label={`Read written work by ${image.creatorName || "a creator"}`}>
                        <span className="discovery-text-label">Written work</span>
                        <span className="discovery-text-excerpt">{text}</span>
                        <span className="discovery-text-more">Read full work ↗</span>
                      </a>
                    ) : (
                      <Link to={creatorPath(image)} className="discovery-image-link">
                        {failedImages[imageKey(image)] ? (
                          <span className="discovery-image-unavailable">Photo unavailable</span>
                        ) : (
                          <img src={resolveCreatorImageUrl(image.imageUrl)} alt={`Portfolio work by ${image.creatorName || "a creator"}`} loading="lazy"
                            onError={() => handleWorkError(image)} />
                        )}
                      </Link>
                    )}
                    <div className={`discovery-card-details${image.mediaType === "video" ? " discovery-card-details-video" : ""}`}>
                      <div><Link to={creatorPath(image)}>{image.creatorName || "Creator"}</Link><span>{image.category || "Creative work"}</span></div>
                      {account && !previewOnly ? (
                        <button type="button" disabled={boardBusy || Boolean(failedImages[imageKey(image)])} onClick={() => {
                          setBoardError("");
                          setSaveImage(image);
                        }} aria-label={`${savedAnywhere ? "Manage saved boards for" : "Choose a board for"} work by ${image.creatorName || "a creator"}`}>
                          {savedAnywhere ? "Saved ✓" : "Save +"}
                        </button>
                      ) : (
                        <button type="button" disabled={Boolean(failedImages[imageKey(image)])} onClick={() => setView("board")}>Save +</button>
                      )}
                    </div>
                  </article>
                );
                return view === "discover" && discoveryAdsEnabled && (index + 1) % 24 === 0
                  ? [card, <DiscoveryAd key={`ad-${index}`} />] : [card];
              })}
            </div>
          )}
          {!colourLoading && visibleCount < filtered.length && <button className="discovery-more" type="button" onClick={() => setVisibleCount((count) => count + 48)}>Show more</button>}
          <p className="discovery-hint">Colour matches are approximate. Saving an image does not grant permission to reuse it.</p>
        </section>
      </main>
      <dialog className="discovery-save-dialog" ref={saveDialog} onClose={() => setSaveImage(null)} aria-labelledby="discovery-save-title">
        <div className="discovery-save-heading">
          <div>
            <span className="discovery-board-kicker">YOUR COLLECTION</span>
            <h2 id="discovery-save-title">Save to a board</h2>
            <p>Keep this work wherever it inspires you.</p>
          </div>
          <button type="button" className="discovery-save-close" onClick={() => saveDialog.current.close()} aria-label="Close">×</button>
        </div>
        {boardError && <p className="discovery-error" role="alert">{boardError}</p>}
        {boardsLoading ? <p className="discovery-save-message" role="status">Loading your boards…</p> : boards.length ? (
          <div className="discovery-save-list">
            {boards.map((board) => {
              const saved = saveImage && board.items.includes(imageKey(saveImage));
              return (
                <button key={board.id} type="button" disabled={boardBusy || !saveImage}
                  onClick={() => toggleSave(board.id, saveImage.accountId, saveImage.imageId, saved)}
                  aria-pressed={Boolean(saved)}>
                  <span className="discovery-save-board-icon" aria-hidden="true">▦</span>
                  <span className="discovery-save-board-name">{board.name}</span>
                  <span className="discovery-save-action">{saved ? "Saved ✓" : "Save +"}</span>
                </button>
              );
            })}
          </div>
        ) : !boardError && (
          <div className="discovery-save-no-boards">
            <p>Create a board first, then come back and save this work.</p>
            <button type="button" onClick={() => { setSaveImage(null); setView("board"); }}>Create a board <span aria-hidden="true">→</span></button>
          </div>
        )}
      </dialog>
      <Footer showAbout={false} />
    </div>
  );
}
