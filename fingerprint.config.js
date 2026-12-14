// 런타임을 마이너(major.minor) 단위로 분리한다. 1.1.x 패치끼리는 런타임 공유, 1.0.x와는 분리.
// 마이너 올릴 때 app.json version만 바꾸면 자동 반영된다.
const { version } = require('./app.json').expo;
const [major, minor] = version.split('.');

/** @type {import('@expo/fingerprint').Config} */
module.exports = {
  extraSources: [
    {
      type: 'contents',
      id: 'resetday-runtime-minor',
      contents: `${major}.${minor}`,
      reasons: ['resetday-runtime-minor'],
    },
  ],
};
