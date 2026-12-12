import { FILE_ANSWER_ID, SEARCH_ANSWER_ID } from './file-entry-ids';
import { HomeSearch } from './HomeSearch';
import { HOME_SEARCH_LOOK, HOME_SEARCH_ICON_CLASS, homeSearchWords } from './home-search-words';
import { ArrowUpRight, Search, X } from './icons';

/** The file and search launchers keep their original event and result targets. */
export function HomeHero({ toolCount }: { toolCount: number }) {
  return (
    <section className="library-hero" data-hero="">
      <div className="library-intro">
        <h1>
          Your browser
          <br />
          <em>toolbox.</em>
        </h1>
        <p>
          Convert files, clean up data, and edit media. All {toolCount} tools run on your device.
        </p>
        <HomeSearch
          words={{ ...homeSearchWords(toolCount), placeholder: 'Find a tool or describe a task…' }}
          look={HOME_SEARCH_LOOK}
          icon={
            <span className={HOME_SEARCH_ICON_CLASS}>
              <Search />
            </span>
          }
          clearIcon={<X aria-hidden="true" />}
        />
      </div>
      <div className="file-station" data-drop-well="">
        <button type="button" data-file-open="" className="file-open">
          <span aria-hidden="true" className="file-art">
            <span className="file-tab" />
            <span className="file-back" />
            <span className="sheet sheet-code">{'{ }'}</span>
            <span className="sheet sheet-pic">
              <i />
            </span>
            <span className="sheet sheet-doc">
              <i />
              <i />
              <i />
            </span>
            <span className="file-front">
              <i>↗</i>
            </span>
          </span>
          <span className="file-caption">
            <strong>Start with a file</strong>
            <ArrowUpRight aria-hidden="true" />
          </span>
        </button>
        <div className="station-foot">
          <span data-drop-kind="">Drop a file or click to browse</span>
          <button data-file-paste="" type="button">
            Paste
          </button>
        </div>
      </div>
      <div className="library-answer" id={SEARCH_ANSWER_ID} />
      <div className="library-answer" id={FILE_ANSWER_ID} />
    </section>
  );
}
