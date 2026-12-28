const $ = selector => document.querySelector(selector);
const lines = [
  {audio:'river', text:'I never knew you lived so close to the river.'},
  {audio:'walk', text:'We can take a walk in the morning.'}
];
const preview = $('.preview');
const listen = $('.listen');
const feedback = $('.feedback');
const response = $('.response');
const input = $('.entry input');
const speed = $('select');
const bars = [22,36,55,30,67,83,59,34,21,39,54,39,22,46,75,91,61,38,53,27,20,45,70,50,29,44,58,32,16,28,46,24,16];
for (const height of bars) {
  const bar = document.createElement('i');
  bar.style.height = height + '%';
  $('.wave').append(bar);
}
let index = 0;
let words, hits, hints;
let current;
function progress(part = .66, time = 3) {
  [...$('.wave').children].forEach((bar,i)=>bar.classList.toggle('ahead', i >= part * bars.length));
  $('.time').textContent = '0:0' + time;
}
progress();
function stop() {
  current?.pause();
  current = null;
  for (const button of [preview, listen]) {
    button.classList.remove('playing');
    button.setAttribute('aria-label', button === preview ? '试听英语例句' : '播放原声');
  }
  progress();
}
function play(button, restart = false) {
  const wasPlaying = button.classList.contains('playing');
  stop();
  if (wasPlaying && !restart) return;
  const demo = button === listen;
  const line = lines[demo ? index : 0];
  const audio = new Audio(typeof demoClips === 'undefined' ? 'assets/' + line.audio + '.mp3' : demoClips[line.audio]);
  current = audio;
  button.classList.add('playing');
  button.setAttribute('aria-label','停止播放');
  $('#preview-error').textContent = '';
  if (demo) {
    audio.playbackRate = Number(speed.value);
    feedback.textContent = '正在播放第 ' + (index + 1) + ' 句…';
  } else {
    progress(0);
    audio.ontimeupdate = () => {
      if (current === audio && audio.duration) progress(audio.currentTime / audio.duration, Math.ceil(audio.duration - audio.currentTime));
    };
  }
  audio.onended = () => {
    if (audio !== current) return;
    stop();
    if (demo) feedback.textContent = '已自动暂停。试着复述，或输入听到的英文。';
  };
  audio.play().catch(() => {
    if (audio !== current) return;
    stop();
    (demo ? feedback : $('#preview-error')).textContent = '音频加载失败，请稍后重试。';
  });
}
preview.onclick = () => play(preview);
listen.onclick = () => {
  if (listen.classList.contains('playing')) feedback.textContent = '已停止，点重听从句首播放。';
  play(listen);
};
$('.replay').onclick = () => play(listen, true);
speed.onchange = () => {
  if (listen.classList.contains('playing')) current.playbackRate = Number(speed.value);
};
function reset() {
  words = lines[index].text.slice(0,-1).split(' ');
  hits = words.map(()=>false);
  hints = words.map(()=>0);
  response.replaceChildren();
  input.value = '';
  $('.counter').textContent = '第 ' + (index + 1) + ' / 2 句';
  $('.next').textContent = index ? '再练一轮' : '下一句';
}
reset();
$('.next').onclick = () => {
  stop();
  index = 1 - index;
  reset();
  feedback.textContent = '点击播放键开始，网页演示不使用麦克风。';
};
function render() {
  response.replaceChildren();
  words.forEach((word,i)=>{
    if (i) response.append(' ');
    if (hits[i] || hints[i] === 2) {
      response.append(word);
      return;
    }
    const blank = document.createElement('button');
    blank.style.width = Math.max(1.3, word.length * .58) + 'em';
    blank.textContent = hints[i] ? word[0] : ' ';
    blank.setAttribute('aria-label','第 ' + (i+1) + ' 个词，显示' + (hints[i] ? '单词' : '首字母'));
    blank.onclick = () => {
      hints[i]++;
      render();
      response.querySelectorAll('button')[hints.slice(0,i).filter((n,j)=>!hits[j] && n<2).length]?.focus({preventScroll:true});
    };
    response.append(blank);
  });
  response.append('.');
}
$('.reveal').onclick = () => {
  response.textContent = lines[index].text;
  feedback.textContent = '对照原文重听一次，也可以继续输入练习。';
};
$('.entry').onsubmit = event => {
  event.preventDefault();
  const answer = input.value.toLowerCase().match(/[a-z]+/g);
  if (!answer) {
    feedback.textContent = '先输入一个或多个英文单词。';
    input.focus();
    return;
  }
  stop();
  // Preserve prior matches and allow out-of-vocabulary words to be skipped.
  let cursor = 0;
  for (const token of answer) {
    const match = words.findIndex((word,i)=>i >= cursor && !hits[i] && word.toLowerCase() === token);
    if (match !== -1) {
      hits[match] = true;
      cursor = match + 1;
    }
  }
  render();
  input.value = '';
  const count = hits.filter(Boolean).length;
  feedback.textContent = count === words.length ? '全部匹配！可以跟着原声再读一遍。' :
    '已匹配 ' + count + ' / ' + words.length + ' 个词。点空白处看提示，或继续补词。';
  input.focus();
};
const copy = $('#copy-address');
copy.onclick = async () => {
  const address = $('.address code');
  try {
    await navigator.clipboard.writeText(address.textContent);
    copy.lastElementChild.textContent = '已复制';
  } catch {
    window.getSelection().selectAllChildren(address);
    copy.lastElementChild.textContent = '请手动复制';
  }
};
