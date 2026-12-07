-- 姓名：chenfu 学号：24001010609 时间：2026-12-07
CREATE DATABASE IF NOT EXISTS chenfu_qqmusic DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE chenfu_qqmusic;

CREATE TABLE IF NOT EXISTS chenfu_users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(30) NOT NULL UNIQUE,
  nickname VARCHAR(30) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  avatar VARCHAR(255) NOT NULL DEFAULT '/images/chenfu-avatar.svg',
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  status TINYINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chenfu_songs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  artist VARCHAR(100) NOT NULL,
  album VARCHAR(100) NOT NULL DEFAULT '',
  cover VARCHAR(255) NOT NULL DEFAULT '/images/chenfu-cover-01.svg',
  audio_url VARCHAR(255) NOT NULL DEFAULT '/assets/chenfu-preview.mp3',
  genre VARCHAR(30) NOT NULL DEFAULT '流行',
  duration INT NOT NULL DEFAULT 210,
  description TEXT,
  lyrics TEXT,
  plays BIGINT NOT NULL DEFAULT 0,
  release_date DATE NULL,
  status TINYINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX chenfu_song_search (title, artist),
  INDEX chenfu_song_genre (genre)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chenfu_playlists (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(100) NOT NULL,
  subtitle VARCHAR(150) NOT NULL DEFAULT '',
  cover VARCHAR(255) NOT NULL DEFAULT '/images/chenfu-cover-01.svg',
  category VARCHAR(30) NOT NULL DEFAULT '推荐',
  description TEXT,
  plays BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX chenfu_playlist_category (category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chenfu_playlist_songs (
  playlist_id INT NOT NULL,
  song_id INT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (playlist_id, song_id),
  CONSTRAINT chenfu_playlist_fk FOREIGN KEY (playlist_id) REFERENCES chenfu_playlists(id) ON DELETE CASCADE,
  CONSTRAINT chenfu_song_fk FOREIGN KEY (song_id) REFERENCES chenfu_songs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chenfu_favorites (
  user_id INT NOT NULL,
  song_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, song_id),
  CONSTRAINT chenfu_favorite_user_fk FOREIGN KEY (user_id) REFERENCES chenfu_users(id) ON DELETE CASCADE,
  CONSTRAINT chenfu_favorite_song_fk FOREIGN KEY (song_id) REFERENCES chenfu_songs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chenfu_history (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  song_id INT NOT NULL,
  played_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX chenfu_history_user (user_id, played_at),
  CONSTRAINT chenfu_history_user_fk FOREIGN KEY (user_id) REFERENCES chenfu_users(id) ON DELETE CASCADE,
  CONSTRAINT chenfu_history_song_fk FOREIGN KEY (song_id) REFERENCES chenfu_songs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO chenfu_users (id, username, nickname, password_hash, role, created_at) VALUES
(1, 'chenfu', 'chenfu', '$2b$10$SIvvGahLAmXhJ4iZ12gj4.lLrVquOCFLeJXVnK08Wri0riGmTm80K', 'admin', '2026-12-01 08:00:00'),
(2, '24001010609', 'chenfu同学', '$2b$10$SIvvGahLAmXhJ4iZ12gj4.lLrVquOCFLeJXVnK08Wri0riGmTm80K', 'user', '2026-12-02 09:30:00'),
(3, 'musicfan', '音乐爱好者', '$2b$10$SIvvGahLAmXhJ4iZ12gj4.lLrVquOCFLeJXVnK08Wri0riGmTm80K', 'user', '2026-12-03 16:20:00');

INSERT IGNORE INTO chenfu_songs (id, title, artist, album, cover, genre, duration, description, lyrics, plays, release_date) VALUES
(1, '晴天', '周杰伦', '叶惠美', '/images/chenfu-cover-01.svg', '流行', 269, '熟悉的吉他前奏响起，青春里的风与阳光也一起回来了。周杰伦用细腻的旋律记录那些没有说出口的心事。', '故事的小黄花\n从出生那年就飘着\n童年的荡秋千\n随记忆一直晃到现在\n\n吹着前奏望着天空\n我想起花瓣试着掉落\n为你翘课的那一天\n花落的那一天\n教室的那一间\n我怎么看不见', 12863400, '2003-07-31'),
(2, '七里香', '周杰伦', '七里香', '/images/chenfu-cover-02.svg', '流行', 296, '诗一般的歌词与清澈编曲交织，像夏日午后掠过窗台的风，是关于初恋最温柔的注脚。', '窗外的麻雀\n在电线杆上多嘴\n你说这一句\n很有夏天的感觉\n\n手中的铅笔\n在纸上来来回回\n我用几行字形容你是我的谁', 10682900, '2004-08-03'),
(3, '告白气球', '周杰伦', '周杰伦的床边故事', '/images/chenfu-cover-03.svg', '流行', 215, '轻快的旋律带着法式浪漫，甜甜的歌词让每一次心动都有了具体模样。', '塞纳河畔 左岸的咖啡\n我手一杯 品尝你的美\n留下唇印的嘴\n\n花店玫瑰 名字写错谁\n告白气球 风吹到对街\n微笑在天上飞', 15630200, '2016-06-24'),
(4, '起风了', '买辣椒也用券', '起风了', '/images/chenfu-cover-04.svg', '民谣', 325, '从少年心气到释然回望，歌声陪我们走过漫长旅途，也陪我们再次出发。', '这一路上走走停停\n顺着少年漂流的痕迹\n迈出车站的前一刻\n竟有些犹豫\n\n我曾难自拔于世界之大\n也沉溺于其中梦话\n不得真假 不做挣扎 不惧笑话', 18972500, '2018-12-03'),
(5, '小城夏天', 'LBI利比', '小城夏天', '/images/chenfu-cover-05.svg', '流行', 173, '明亮节奏与清爽唱腔组成夏日限定画面，适合在路上打开，让好心情随节拍发生。', '橘黄色的日落吞没在海平线\n夜色慢慢摊开露出星光点点\n我听着耳机中 Jay 的音乐\n从等你下课到手写的从前', 14201800, '2022-04-02'),
(6, '罗生门（Follow）', '梨冻紧 / Wiz_H张子豪', '罗生门', '/images/chenfu-cover-06.svg', '说唱', 192, '旋律与说唱交错推进，讲述关系里各自的视角与真心，副歌极具记忆点。', '我看着你的眼睛\n想找到残留的讯息\n那些没说完的话\n就留在今晚的风里', 9865300, '2023-06-01'),
(7, '唯一', '告五人', '运气来得若有似无', '/images/chenfu-cover-07.svg', '摇滚', 270, '克制而真诚的演唱将爱意层层展开，简单的一句唯一，拥有最坚定的重量。', '你真的懂唯一的定义\n并不简单如呼吸\n你真的希望你能厘清\n若没交心怎么说明', 17246600, '2020-12-31'),
(8, '爱人错过', '告五人', '我肯定在几百年前就说过爱你', '/images/chenfu-cover-08.svg', '摇滚', 292, '复古摇滚节拍包裹遗憾与洒脱，适合把音量调大，在人海中继续勇敢前行。', '我肯定在几百年前就说过爱你\n只是你忘了 我也没记起\n走过 路过 没遇过\n回头 转头 还是错', 13579200, '2019-06-14'),
(9, '多远都要在一起', 'G.E.M.邓紫棋', '新的心跳', '/images/chenfu-cover-09.svg', '流行', 217, '温柔钢琴与充满力量的声线相互支撑，距离无法阻挡坚定爱意。', '想听你听过的音乐\n想看你看过的小说\n我想收集每一刻\n我想看到你眼里的世界', 11863300, '2015-11-06'),
(10, '句号', 'G.E.M.邓紫棋', '摩天动物园', '/images/chenfu-cover-10.svg', '流行', 238, '把告别写进旋律，也把成长唱得坦荡。画下句号不是结束，而是重新认识自己。', '可惜我们终于来到一个句号\n窗外不愿飞的蜂鸟也在哀悼\n城市再也不会听到我们争吵\n你会不会少了一点烦恼', 10901800, '2019-11-22'),
(11, '若月亮没来', '王宇宙Leto / 乔浚丞', '若月亮没来', '/images/chenfu-cover-11.svg', '流行', 184, '柔软旋律像夜色里的一束微光，愿每个等待的人都能被温柔回应。', '若是月亮还没来\n路灯也可照窗台\n照着白色的山茶花微微开\n若是晨风还没来\n晚风也可吹入怀', 20126600, '2024-01-18'),
(12, '是妈妈是女儿', '黄绮珊 / 希林娜依高', '是妈妈是女儿', '/images/chenfu-cover-12.svg', '流行', 302, '两代女声真诚对话，把牵挂、理解与成长唱进日常，温柔却直击心底。', '我的孩子啊\n我不知道自己做得够好吗\n我是第一次做妈妈\n尽管岁月已吹白我的头发', 8654200, '2023-01-21'),
(13, '稻香', '周杰伦', '魔杰座', '/images/chenfu-cover-13.svg', '流行', 223, '轻快的乡村节奏带着稻香与蝉鸣，提醒忙碌的我们珍惜最简单的快乐。', '对这个世界如果你有太多的抱怨\n跌倒了就不敢继续往前走\n为什么人要这么的脆弱堕落\n请你打开电视看看', 16792000, '2008-10-15'),
(14, '偷心', '张学友', '偷心', '/images/chenfu-cover-14.svg', '经典', 252, '岁月沉淀后的深情演绎，经典旋律再次响起，依旧让人一见倾心。', '是寂寞慢慢占领我的心\n长夜里愈来愈冷清\n回忆里愈来愈孤寂\n是后悔慢慢侵蚀我的心', 7658100, '1994-08-23'),
(15, '隆里电丝', '盛宇 / KEY.L刘聪', '隆里电丝', '/images/chenfu-cover-15.svg', '说唱', 201, '复古舞曲节奏碰撞中文说唱，松弛又热烈，开启一场不设限的派对。', 'Oh baby woo woo woo\n lonely dance\n我本以为你是我的 only one\n到最后剩我一个人 lonely dance', 11246900, '2022-06-18'),
(16, '悬溺', '葛东琪', '悬溺', '/images/chenfu-cover-16.svg', '电子', 196, '氛围电子音色与循环旋律营造失重感，让情绪随节奏漂浮、坠落再被接住。', '我主张制止不了就放任\n这欲望与绝望之争\n余温她却喜欢过门\n临走呢还随手关了灯', 14783200, '2019-10-18');

INSERT IGNORE INTO chenfu_playlists (id, title, subtitle, cover, category, description, plays) VALUES
(1, '每日推荐：今天也要好心情', '根据你的音乐口味每日更新', '/images/chenfu-cover-11.svg', '推荐', '从清晨到夜晚，把刚刚好的旋律放进你的生活。每一首都是根据近期热门与收藏偏好挑选的心情礼物。', 2368000),
(2, '华语流行：耳机里的温柔', '那些一开口就心动的华语旋律', '/images/chenfu-cover-09.svg', '华语', '收录华语流行的新歌与经典，让细腻的人声陪你度过通勤、学习和独处时刻。', 1896000),
(3, '周杰伦的青春纪念册', '从前从前，有个人爱你很久', '/images/chenfu-cover-01.svg', '华语', '晴天、七里香、稻香，一张歌单收藏关于周杰伦与青春的共同记忆。', 3286000),
(4, '通勤路上能量补给', '节奏开启，今天也元气满格', '/images/chenfu-cover-05.svg', '流行', '轻快、明亮、不吵闹，用充满能量的旋律唤醒城市里的每一个清晨。', 986000),
(5, '深夜情绪收容所', '今晚，让音乐听懂你的心事', '/images/chenfu-cover-16.svg', '情绪', '当城市慢下来，戴上耳机，让旋律接住没有说出口的情绪。', 1523000),
(6, '学习专注自习室', '保持专注，也保持松弛', '/images/chenfu-cover-04.svg', '学习', '适合阅读、写作与自习的舒缓合集，为专注留出恰到好处的背景声音。', 756000),
(7, '热门新歌速递', '最近大家都在听这些歌', '/images/chenfu-cover-03.svg', '流行', '聚合近期热门新歌与上升旋律，第一时间发现你的下一首单曲循环。', 2189000),
(8, '运动节奏不停', '每一步都踩在节拍上', '/images/chenfu-cover-15.svg', '运动', '用说唱、摇滚和电子节拍点燃运动状态，让汗水和音乐一起释放。', 1128000);

INSERT IGNORE INTO chenfu_playlist_songs (playlist_id, song_id, sort_order) VALUES
(1, 11, 1), (1, 5, 2), (1, 3, 3), (1, 9, 4), (1, 1, 5), (1, 15, 6),
(2, 7, 1), (2, 9, 2), (2, 10, 3), (2, 12, 4), (2, 4, 5),
(3, 1, 1), (3, 2, 2), (3, 3, 3), (3, 13, 4),
(4, 5, 1), (4, 15, 2), (4, 8, 3), (4, 3, 4), (4, 11, 5),
(5, 16, 1), (5, 6, 2), (5, 7, 3), (5, 10, 4), (5, 14, 5),
(6, 4, 1), (6, 2, 2), (6, 9, 3), (6, 12, 4),
(7, 11, 1), (7, 5, 2), (7, 6, 3), (7, 15, 4), (7, 16, 5),
(8, 15, 1), (8, 8, 2), (8, 16, 3), (8, 13, 4), (8, 5, 5);

INSERT IGNORE INTO chenfu_favorites (user_id, song_id) VALUES (2, 1), (2, 7), (2, 11);
