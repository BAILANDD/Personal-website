window.OPERATIONS_CASES = {
  'mimoon-party': {
    title: 'Mimoon Party',
    subtitle: '海外社交平台活动策划',
    cover: 'assets/operations/mimoon/cosmic-fortune.webp',
    sectionOrder: ['overview', 'gallery'],
    sectionTitles: {gallery: 'Campaign Gallery · 活动策划'},
    copy: {overview: '为 Mimoon Party 策划幸运礼物、双人互动和游戏阵营挑战活动。'},
    activities: [
      {
        title: 'Cosmic Fortune',
        dates: '2026.11.28–12.01',
        banner: 'assets/operations/mimoon/cosmic-fortune.webp',
        text: '参与 Lucky Gift 玩法，累计中奖达到 200,000 Coins，即可获得星际限定座驾（15 天）和 10,000 Coins。'
      },
      {
        title: 'Twin Stars',
        dates: '2026.11.18–11.27',
        banner: 'assets/operations/mimoon/twin-stars.webp',
        text: '一男一女组成搭档并互赠普通礼物，累计消耗达到 200,000 Coins，双方各获得 3,000 Coins 和头像框（10 天）。'
      },
      {
        title: 'Game Team Battle',
        dates: '2026.11.11–11.14',
        banner: 'assets/operations/mimoon/game-team-battle.webp',
        text: '连续 3 天每日累计游戏消耗达到 500,000 Coins，即可获得 5,000 Coins 和对应阵营座驾（15 天）。'
      }
    ]
  },
  'merchant-operations': {title: '医美商家运营', subtitle: '本地生活 / 商家运营'},
  'bar-events': {title: '线下酒吧运营', subtitle: '线下活动策划与执行'},
  'jidaichufa': {
    title: '亟待出发', subtitle: '微信公众号内容运营', earlier: true,
    credit: '2020 年 · 团队项目', contribution: ''
  }
};

window.operationsViews = function (esc) {
  const sections = {
    overview: 'Project Overview · 项目概览',
    background: 'Background & Objectives · 项目背景与目标',
    role: 'My Role · 个人职责与参与范围',
    strategy: 'Strategy & Execution · 运营策略与执行',
    results: 'Results & Impact · 成果与数据',
    reflection: 'Reflection · 项目复盘',
    gallery: 'Gallery · 活动物料与图片'
  };
  function detail(item) {
    const blocks = (item.sectionOrder || Object.keys(sections)).map(key => {
      const heading = item.sectionTitles?.[key] || sections[key] || key;
      let content = esc(item.copy?.[key] || '待补充');
      if (key === 'overview') content = esc(item.copy?.overview || item.subtitle);
      if (key === 'role' && 'contribution' in item) content = '个人贡献 · ' + esc(item.contribution || '待补充');
      if (key === 'gallery' && item.activities?.length) {
        content = `<div class="operations-campaigns">${item.activities.map(activity => `
          <article class="operations-campaign">
            <a href="${esc(activity.banner)}" target="_blank" rel="noopener" aria-label="查看 ${esc(activity.title)} 原尺寸海报">
              <img src="${esc(activity.banner)}" width="2048" height="494" loading="lazy" alt="${esc(activity.title)} 活动海报">
            </a>
            <div class="operations-campaign-copy">
              <p class="operations-campaign-date">${esc(activity.dates)}</p>
              <h3>${esc(activity.title)}</h3>
              <p>${esc(activity.text)}</p>
            </div>
          </article>`).join('')}</div>`;
      }
      if (key === 'gallery' && item.images?.length) content = item.images.map(img =>
        '<img loading="lazy" src="' + esc(img.src) + '" alt="' + esc(img.alt || '') + '">').join('');
      return '<section class="detail-section"><h2>' + esc(heading) + '</h2><div class="detail-copy">' + content + '</div></section>';
    });
    return `<article class="explorer-detail"><header><h1>${esc(item.title)}</h1><p>${esc(item.subtitle)}</p>${item.credit ? '<p>' + esc(item.credit) + '</p>' : ''}</header>${blocks.join('')}</article>`;
  }
  return {detail};
};
