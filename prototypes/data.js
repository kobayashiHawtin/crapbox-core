(function (global) {
  'use strict';

  var SITE = 'https://scrapbox.io/crapbox/';

  var MEMBER_ORDER = ['kbyshwtn', 'nozakimugai', 'Kai', 'shomabo333', 'toreytak'];

  var MEMBERS = {
    kbyshwtn: {
      name: 'kbyshwtn',
      glyph: [
        '....#...',
        '...##...',
        '...##...',
        '..#.#...',
        '..#.#...',
        '.#...#..',
        '.#...#..',
        '#.....#.'
      ]
    },
    nozakimugai: {
      name: 'nozakimugai',
      glyph: [
        '........',
        '..####..',
        '.#....#.',
        '#..##..#',
        '#..##..#',
        '#..##..#',
        '.#....#.',
        '..####..'
      ]
    },
    Kai: {
      name: 'Kai',
      glyph: [
        '........',
        '...###..',
        '..#...#.',
        '.#.....#',
        '.#.....#',
        '..#...#.',
        '...###..',
        '#######.'
      ]
    },
    shomabo333: {
      name: 'shomabo333',
      glyph: [
        '.#.#.#.#',
        '########',
        '#......#',
        '#.####.#',
        '#.#..#.#',
        '#.####.#',
        '#......#',
        '########'
      ]
    },
    toreytak: {
      name: 'toreytak',
      glyph: [
        '##......',
        '.##.....',
        '..##....',
        '...##...',
        '....##..',
        '.....##.',
        '......##',
        '.......#'
      ]
    }
  };

  var DATE_GLYPHS = {
    rain: [
      '...#....',
      '...#....',
      '..###...',
      '..###...',
      '.#####..',
      '.#####..',
      '..###...',
      '........'
    ],
    ripple: [
      '...#....',
      '..#.#...',
      '.#...#..',
      '#..#..#.',
      '#..#..#.',
      '.#...#..',
      '..#.#...',
      '...#....'
    ],
    steam: [
      '.#...#..',
      '..#..#..',
      '.#...#..',
      '..#..#..',
      '.#...#..',
      '..#..#..',
      '.#...#..',
      '........'
    ],
    cloud: [
      '........',
      '..###...',
      '.#####..',
      '#######.',
      '########',
      '.######.',
      '........',
      '........'
    ]
  };

  var DATE_GLYPH_NAMES = ['rain', 'ripple', 'steam', 'cloud'];

  var CATEGORIES = ['倫理・身振り', '鑑賞・かたち', '生活・制作', '共同日記'];

  function url(title) {
    return SITE + encodeURIComponent(title);
  }

  var PAGES = [
    {
      id: 'hikikaesu',
      title: '引き返すこと',
      url: url('引き返すこと'),
      date: '2026/09/07',
      members: ['kbyshwtn'],
      category: '倫理・身振り',
      digest: 'とは宿命付けられた滑稽さである。',
      body: [
        { q: true, t: '引き返すこととは宿命付けられた滑稽さである。' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: '引き返すこととは宿命付けられた滑稽さである。' }
      ],
      links: [
        { title: '東洋哲学に傾倒した理由' },
        { title: '技術は滑稽', id: 'gijutsu' },
        { title: '身振りに主体性を見出す' }
      ]
    },
    {
      id: 'yaku',
      title: '私に役を与えない',
      url: url('私に役を与えない'),
      date: '2026/12/17',
      members: ['kbyshwtn'],
      category: '倫理・身振り',
      digest: '身振りという場。物語の専制に抗う最小限の足場。',
      body: [
        { t: '自らに役を与えて世界を物語として認識することへの違和感。' },
        { q: true, t: '身振りという場。物語の専制に抗う最小限の足場' },
        { q: true, t: 'ケトルの身振り、雨の身振り' },
        { q: true, t: '身振りは分節化の摩擦であり、故に質量の特徴である' },
        { q: true, t: '明滅のように分節して都度現れる世界' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: '身振りは分節化の摩擦であり、故に質量の特徴である' }
      ],
      links: [
        { title: '引き返すこと', id: 'hikikaesu' },
        { title: '可塑性を枯らさない', id: 'kasei' },
        { title: '身振りに主体性を見出す' }
      ]
    },
    {
      id: 'gijutsu',
      title: '技術は滑稽',
      url: url('技術は滑稽'),
      date: '2025/11/29',
      members: ['kbyshwtn', 'Kai', 'nozakimugai'],
      category: '倫理・身振り',
      digest: '成功してると見せかけて、遍く挫折が運命づけられている。',
      body: [
        { t: 'バーで久々に会った友人との会話。記憶の追体験やデジタルツインの話になった。' },
        { q: true, t: '技術は成功してると見せかけてはいるが遍く挫折が運命づけられてるから滑稽で好き' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: '技術は成功してると見せかけてはいるが遍く挫折が運命づけられてるから滑稽で好き' },
        { m: 'Kai', t: '追体験はどこまで行っても完全な追体験にはならない' },
        { m: 'nozakimugai', t: '突き詰めると技術の話じゃなくなるから滑稽に見える' }
      ],
      links: [
        { title: '引き返すこと', id: 'hikikaesu' },
        { title: '把握する', id: 'grasp' },
        { title: 'デジタルツイン' }
      ]
    },
    {
      id: 'grasp',
      title: '把握する',
      url: url('把握する'),
      date: '2026/12/17',
      members: ['kbyshwtn'],
      category: '倫理・身振り',
      digest: '把握するには掴み取って自分へ引き戻す手の動きが含まれる。',
      body: [
        { t: 'エドゥアール・グリッサンの不透明性（opacity）について。' },
        { q: true, t: '把握する（to grasp）には周囲のものを掴み取って自分へ引き戻す手の動きが含まれる' },
        { q: true, t: '関係性という開かれた全体性から差し引くべきは統一性の原理' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: '関係性という開かれた全体性から差し引くべきは統一性の原理' }
      ],
      links: [
        { title: '私に役を与えない', id: 'yaku' },
        { title: '技術は滑稽', id: 'gijutsu' },
        { title: '不透明なままにしておく制作論' }
      ]
    },
    {
      id: 'sekizui',
      title: '脊髄を観察する',
      url: url('脊髄を観察する'),
      date: '2026/09/04',
      members: ['nozakimugai', 'kbyshwtn', 'Kai', 'toreytak'],
      category: '鑑賞・かたち',
      digest: '同じ形が反復する。よく見ると線はヨレて不均一だ。',
      body: [
        { t: '考える前に知覚に集中する。' },
        { q: true, t: '絵を見ている自分の目を見る、音楽を聴いている自分の耳を聴く' },
        { t: '同じ形が反復しているように見えるけど、よく見ると線がかなりヨレていて不均一だ。→ 皺化／襞化' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: '純粋知覚より先にテクニカルタームが動員されてしまう難しさ' },
        { m: 'nozakimugai', t: '「ここの、これなんだよ！」から再出発する引き返し' }
      ],
      links: [
        { title: '「かたち」の植民地化・脱植民地化', id: 'katachi' },
        { title: 'もの派', id: 'monoha' },
        { title: 'モエレ沼公園', id: 'moere' }
      ]
    },
    {
      id: 'moere',
      title: 'モエレ沼公園',
      url: url('モエレ沼公園'),
      date: '2026/09/09',
      members: ['nozakimugai', 'Kai'],
      category: '鑑賞・かたち',
      digest: 'モダニズムは小さな綻びと戦い続け、いつまでも完成しない。',
      body: [
        { t: 'イサム・ノグチ最晩年の公園。「地球を彫刻する」。' },
        { t: '抽象的な造形にモダニズムのディストピア性を感じる。' },
        { t: 'ところが常にどこかで草刈りやメンテナンス、閉鎖がある。' },
        { q: true, t: 'モダニズムは常に小さな綻びと争い続けなければならず、いつまで経っても完成しない' }
      ],
      dialogue: [
        { m: 'Kai', t: '丘にボールを蹴り続けることで満たされたことを忘れるな' }
      ],
      links: [
        { title: 'もの派', id: 'monoha' },
        { title: '脊髄を観察する', id: 'sekizui' },
        { title: 'イサム・ノグチ' }
      ]
    },
    {
      id: 'monoha',
      title: 'もの派',
      url: url('もの派'),
      date: '2024/09/04',
      members: ['Kai', 'kbyshwtn'],
      category: '鑑賞・かたち',
      digest: 'ノグチ晩年の石を掘り削る作品が、もの派そのものに見えた。',
      body: [
        { t: '李禹煥や坂本龍一の晩年の関心が好き（Kai）。' },
        { t: '前知識なしにイサム・ノグチ展に行ったとき、晩年の石を掘ったり削ったりしている作品がもの派そのものに見えた（kbyshwtn）。' }
      ],
      dialogue: [
        { m: 'Kai', t: '李禹煥や坂本龍一の晩年の関心が好き' },
        { m: 'kbyshwtn', t: '前知識なしにイサム・ノグチ展に行ったとき、晩年の石を掘ったり削ったりしている作品がもの派そのものに見えた' }
      ],
      links: [
        { title: 'モエレ沼公園', id: 'moere' },
        { title: '脊髄を観察する', id: 'sekizui' }
      ]
    },
    {
      id: 'katachi',
      title: '「かたち」の植民地化・脱植民地化',
      url: url('「かたち」の植民地化・脱植民地化'),
      date: '2026/12/17',
      members: ['kbyshwtn', 'nozakimugai', 'Kai'],
      category: '鑑賞・かたち',
      digest: '「かたちの零度」は存在し得るのか。見えている時点で嘘なのだ。',
      body: [
        { t: '特定の職能や技術に適応し「はっきりした形」になることへの憧れと怖さ。' },
        { q: true, t: '植民地化される前の「かたちの零度」は存在し得るのか' },
        { q: true, t: '存在している・見えている時点で嘘なのだ' }
      ],
      dialogue: [
        { m: 'Kai', t: 'どうしても変わってしまうかたちをどう使用するかを考えたい' }
      ],
      links: [
        { title: '脊髄を観察する', id: 'sekizui' },
        { title: 'もの派', id: 'monoha' },
        { title: '可塑性を枯らさない', id: 'kasei' }
      ]
    },
    {
      id: 'kasei',
      title: '可塑性を枯らさない',
      url: url('可塑性を枯らさない'),
      date: '2026/11/25',
      members: ['nozakimugai'],
      category: '倫理・身振り',
      digest: '可塑性は自分のために取っておく。チグハグなままでいい。',
      body: [
        { q: true, t: '自分の可塑性は時として自分のために取っておかなくてはならない。素直に硬くあること、重たくあること' },
        { t: '頭と身体の反応のチグハグさを、チグハグなままあり続けていいと受け入れる。' },
        { t: '本を頭から終わりまで読もうとしない。' }
      ],
      dialogue: [
        { m: 'nozakimugai', t: '頭と身体の反応のチグハグさを、チグハグなままあり続けていいと受け入れる' }
      ],
      links: [
        { title: '私に役を与えない', id: 'yaku' },
        { title: '「かたち」の植民地化・脱植民地化', id: 'katachi' },
        { title: '2026/11/24', id: 'd1124' }
      ]
    },
    {
      id: 'mimi',
      title: '耳を飾る',
      url: url('耳を飾る'),
      date: '2026/12/17',
      members: ['kbyshwtn'],
      category: '生活・制作',
      digest: 'シンプルなフープにチャームを。フープ選びが難しい。',
      body: [
        { q: true, t: 'グラスコードは気が狂ったデザインのほうがいいと言われている' },
        { t: '指針として、柄シャツは今後一生着ないと決めた。' },
        { t: 'シンプルなフープにチャームをつければいいということがわかってきた。このシンプルなフープ選びが難しい。' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: 'シンプルなフープにチャームをつければいいということがわかってきた。このシンプルなフープ選びが難しい' }
      ],
      links: [
        { title: '日記の書き方', id: 'nikki' },
        { title: 'crapboxのブログコア化', id: 'blogcore' }
      ]
    },
    {
      id: 'nikki',
      title: '日記の書き方',
      url: url('日記の書き方'),
      date: '2026/11/18',
      members: ['kbyshwtn'],
      category: '生活・制作',
      digest: '書かないことも大事にしたい。今くらいでいいかな。',
      body: [
        { t: '共同日記・私的日記・淡々としたログ・SNS感覚の4つを一緒くたにやりたい。' },
        { q: true, t: '書かないこと（書かなかったこと）も大事にしたい' },
        { t: '完璧を目指す必要はないし、今くらいでいいかな。' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: '書かないこと（書かなかったこと）も大事にしたい' }
      ],
      links: [
        { title: 'crapboxのブログコア化', id: 'blogcore' },
        { title: '2026/12/18', id: 'd1218' }
      ]
    },
    {
      id: 'd1218',
      title: '2026/12/18',
      url: url('2026/12/18'),
      date: '2026/12/18',
      members: ['shomabo333', 'nozakimugai', 'kbyshwtn', 'toreytak', 'Kai'],
      category: '共同日記',
      digest: 'ドイツ零年、ライヒの倍音、ベランダの洗濯と grasp。',
      body: [
        { t: '朝6:42にドイツ零年を観た（shomabo333）。' },
        { t: 'ライヒ生誕90年の倍音と新しいビートの骨子（nozakimugai・Kai）。' },
        { t: 'ベランダの洗濯と grasp 概念とサンプリング。「不透明なままにしておく制作論」（kbyshwtn・toreytak）。' }
      ],
      dialogue: [
        { m: 'shomabo333', t: '朝6:42にドイツ零年を観た' },
        { m: 'nozakimugai', t: 'ライヒ生誕90年の倍音と新しいビートの骨子' },
        { m: 'Kai', t: 'ライヒ生誕90年の倍音と新しいビートの骨子' },
        { m: 'kbyshwtn', t: 'ベランダの洗濯と grasp 概念とサンプリング' },
        { m: 'toreytak', t: '不透明なままにしておく制作論' }
      ],
      links: [
        { title: '2026/11/24', id: 'd1124' },
        { title: '把握する', id: 'grasp' },
        { title: '日記の書き方', id: 'nikki' }
      ]
    },
    {
      id: 'blogcore',
      title: 'crapboxのブログコア化',
      url: url('crapboxのブログコア化'),
      date: '2026/12/30',
      members: ['kbyshwtn', 'shomabo333'],
      category: '生活・制作',
      digest: 'いらない機能も乗せちゃう軽いノリが欲しい。',
      body: [
        { q: true, t: '例えいらない機能だとしても乗せちゃうという軽いノリが欲しいかもしれない' },
        { t: 'GitHubにコードを置いて、参加者が好きにPR出せるようにしたい。' },
        { t: 'CMSとしてはCosenseを使いつつ、色々といじっちゃう。' }
      ],
      dialogue: [
        { m: 'kbyshwtn', t: '例えいらない機能だとしても乗せちゃうという軽いノリが欲しいかもしれない' },
        { m: 'shomabo333', t: 'CMSとしてはCosenseを使いつつ色々といじっちゃう' }
      ],
      links: [
        { title: '日記の書き方', id: 'nikki' },
        { title: '耳を飾る', id: 'mimi' },
        { title: '2026/12/18', id: 'd1218' }
      ]
    },
    {
      id: 'd1124',
      title: '2026/11/24',
      url: url('2026/11/24'),
      date: '2026/11/24',
      members: ['shomabo333', 'kbyshwtn', 'nozakimugai', 'Kai'],
      category: '共同日記',
      digest: '台北映像編集と卵かけご飯、機材とライブの話。',
      body: [
        { t: '台北映像編集と卵かけご飯（shomabo333）。' },
        { t: '機材とライブの話（kbyshwtn）。' },
        { t: '可塑性を枯らさないメモとプレイリストコンペ選出（nozakimugai・Kai）。全員で歓声。' }
      ],
      dialogue: [
        { m: 'shomabo333', t: '台北映像編集と卵かけご飯' },
        { m: 'kbyshwtn', t: '機材とライブの話' },
        { m: 'nozakimugai', t: '可塑性を枯らさないメモとプレイリストコンペ選出' },
        { m: 'Kai', t: '可塑性を枯らさないメモとプレイリストコンペ選出' }
      ],
      links: [
        { title: '2026/12/18', id: 'd1218' },
        { title: '可塑性を枯らさない', id: 'kasei' }
      ]
    }
  ];

  function pageById(id) {
    for (var i = 0; i < PAGES.length; i++) {
      if (PAGES[i].id === id) return PAGES[i];
    }
    return null;
  }

  function pageByTitle(title) {
    for (var i = 0; i < PAGES.length; i++) {
      if (PAGES[i].title === title) return PAGES[i];
    }
    return null;
  }

  function dateGlyphFor(index) {
    return DATE_GLYPH_NAMES[index % DATE_GLYPH_NAMES.length];
  }

  function drawGlyph(canvas, rows, fg, bg) {
    if (!canvas) return;
    canvas.width = 8;
    canvas.height = 8;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 8, 8);
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 8, 8);
    }
    ctx.fillStyle = fg || '#000';
    for (var y = 0; y < 8; y++) {
      var row = rows[y] || '';
      for (var x = 0; x < 8; x++) {
        if (row.charAt(x) === '#') ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function drawMemberGlyph(canvas, memberId, fg, bg) {
    var member = MEMBERS[memberId];
    if (!member) return;
    drawGlyph(canvas, member.glyph, fg, bg);
  }

  function drawDateGlyph(canvas, index, fg, bg) {
    var name = dateGlyphFor(index);
    drawGlyph(canvas, DATE_GLYPHS[name], fg, bg);
  }

  var BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  function bayer(x, y) {
    return (BAYER4[y & 3][x & 3] + 0.5) / 16;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  global.CRAPBOX = {
    site: SITE,
    totalPages: 3851,
    memberOrder: MEMBER_ORDER,
    members: MEMBERS,
    dateGlyphs: DATE_GLYPHS,
    dateGlyphNames: DATE_GLYPH_NAMES,
    categories: CATEGORIES,
    pages: PAGES,
    pageById: pageById,
    pageByTitle: pageByTitle,
    dateGlyphFor: dateGlyphFor,
    drawGlyph: drawGlyph,
    drawMemberGlyph: drawMemberGlyph,
    drawDateGlyph: drawDateGlyph,
    bayer: bayer,
    escapeHtml: escapeHtml
  };
})(window);
