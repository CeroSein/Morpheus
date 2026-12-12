import type { Metadata } from 'next';
import { categories, categoryHues } from '@/content/categories';
import { popularToolIds } from '@/content/popular';
import { toolPath } from '@/lib/tool-path';
import { absoluteUrl, siteConfig } from '@/site.config';
import { CategoryMark } from '@/site/CategoryIcon';
import { Faq } from '@/site/Faq';
import { HomeHero } from '@/site/HomeHero';
import { ArrowUpRight, History, Star } from '@/site/icons';
import { JsonLd, ORGANIZATION_ID, organizationSchema, WEBSITE_ID } from '@/site/JsonLd';
import { Link } from '@/site/Link';
import { pageMetadata } from '@/site/metadata';
import { HomePins } from '@/site/PinnedTools';
import { getToolById, toolCount, toolsInCategory } from '@/site/registry';
import { homeFaq, s } from '@/strings/site/pages';
import { s as pinnedStrings } from '@/strings/site/pinned';

const HOME_TOOL_COUNT = toolCount();
const HOME_TITLE = s.homeTitle(siteConfig.name, 'Private browser tool directory');
const HOME_DESCRIPTION = siteConfig.description;
/** The home page's structured data says what the site is and, when a namesake exists, what it is not. */
const HOME_SCHEMA_DESCRIPTION =
  siteConfig.namesake && siteConfig.independenceNote
    ? `${siteConfig.description} ${siteConfig.independenceNote}`
    : siteConfig.description;

export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: '/',
  absoluteTitle: true,
});

export default function HomePage() {
  const total = HOME_TOOL_COUNT;
  const popular = popularToolIds
    .map((id) => getToolById(id))
    .filter((tool) => tool !== undefined)
    .slice(0, 3);
  const faq = homeFaq({
    name: siteConfig.name,
    teamName: siteConfig.teamName,
    domainName: siteConfig.domainName,
    namesake: siteConfig.namesake,
    analytics: siteConfig.analytics,
    errorReports: process.env.NEXT_PUBLIC_ERROR_REPORTS === 'true',
    tools: total,
    categories: categories.length,
  });
  const homeUrl = absoluteUrl('/');

  return (
    <>
      <div className="library">
        <HomeHero toolCount={total} />
        <HomePins
          hues={categoryHues}
          favoritesIcon={<Star />}
          recentIcon={<History />}
          words={{
            yourTools: pinnedStrings.yourTools,
            favorites: pinnedStrings.favorites,
            recent: pinnedStrings.recent,
          }}
        />
        <section aria-labelledby="featured-title">
          <div className="library-heading">
            <h2 id="featured-title">Everyday essentials</h2>
            <a href="#directory">Browse all {total} tools ↓</a>
          </div>
          <div className="feature-grid">
            {popular.map((tool) => (
              <Link
                key={tool.slug}
                href={toolPath(tool)}
                className={'feature feature-' + tool.category}
              >
                <div className="feature-picture" aria-hidden="true">
                  {tool.category === 'pdf' ? (
                    <span className="merge-art">
                      <i>A</i>
                      <i>B</i>
                    </span>
                  ) : tool.category === 'image' ? (
                    <span className="photo-art">
                      <i />
                    </span>
                  ) : (
                    <span className="code-art">
                      <b>{'{ '}</b>
                      <i />
                      <i />
                      <b>{'}'}</b>
                    </span>
                  )}
                </div>
                <div className="feature-copy">
                  <small>{tool.category}</small>
                  <h3>{tool.title}</h3>
                  <p>{tool.description}</p>
                  <ArrowUpRight aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section id="directory" aria-labelledby="directory-title">
          <div className="library-heading">
            <h2 id="directory-title">Tool directory</h2>
            <span>{categories.length} categories</span>
          </div>
          <div className="directory-grid">
            {categories.map((category) => {
              const tools = toolsInCategory(category.id);
              return (
                <details key={category.id} className="directory-group">
                  <summary>
                    <CategoryMark id={category.id} />
                    <strong>{category.name}</strong>
                    <small>{tools.length}</small>
                    <span className="expand-mark" aria-hidden="true" />
                  </summary>
                  <div className="directory-body">
                    <p>{category.blurb}</p>
                    <a href={'/' + category.id + '/'}>Explore category ↗</a>
                    <ul>
                      {tools.map((tool) => (
                        <li key={tool.slug}>
                          <a href={toolPath(tool)}>{tool.title}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              );
            })}
          </div>
        </section>
        <section className="library-faq">
          <h2>{s.faqHeading(siteConfig.name)}</h2>
          <Faq items={faq} />
        </section>
      </div>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            organizationSchema(),
            {
              '@type': 'WebSite',
              '@id': WEBSITE_ID,
              name: siteConfig.name,
              alternateName: [...siteConfig.alternateNames],
              url: homeUrl,
              description: HOME_SCHEMA_DESCRIPTION,
              inLanguage: siteConfig.locale,
              publisher: { '@id': ORGANIZATION_ID },
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: `${homeUrl}?q={search_term_string}`,
                },
                'query-input': 'required name=search_term_string',
              },
            },
            {
              '@type': 'WebApplication',
              '@id': absoluteUrl('/#app'),
              name: HOME_TITLE,
              url: homeUrl,
              description: HOME_SCHEMA_DESCRIPTION,
              inLanguage: siteConfig.locale,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'Any',
              isAccessibleForFree: true,
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
              featureList: categories.map((category) => `${category.name}: ${category.blurb}`),
              isPartOf: { '@id': WEBSITE_ID },
              publisher: { '@id': ORGANIZATION_ID },
            },
            {
              '@type': 'ItemList',
              name: s.browseByCategory,
              numberOfItems: categories.length,
              itemListElement: categories.map((category, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: category.name,
                description: category.blurb,
                url: absoluteUrl(`/${category.id}/`),
              })),
            },
            {
              '@type': 'FAQPage',
              mainEntity: faq.map((item) => ({
                '@type': 'Question',
                name: item.q,
                acceptedAnswer: { '@type': 'Answer', text: item.a },
              })),
            },
          ],
        }}
      />
    </>
  );
}
