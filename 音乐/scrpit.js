document.addEventListener('DOMContentLoaded',function(){
    const localMusicPage=document.getElementById('local-music');
// ---轮播图---
(function() {
    const slides = document.querySelectorAll('.banner-slide');
    const dots = document.querySelectorAll('.dot');
    const prevBtn = document.querySelector('.banner-btn.prev');
    const nextBtn = document.querySelector('.banner-btn.next');

    if (!slides.length) return;   //如果没有轮播图直接退出
    let current = 0;//显示当前是第几张，从0开始
    let timer;      //定时器
    function show(index) {
        if (index >= slides.length) index = 0; //（slide.length是轮播图的数量，共3张）index大于轮播图数量（3）就返回第一张
        if (index < 0) index = slides.length - 1;//index小于0就返回最后一张
        
        // 切换幻灯片
        slides.forEach(s => s.classList.remove('active'));
        dots.forEach(d => d.classList.remove('active'));//遍历每一个元素，先将他们的active都删掉

        slides[index].classList.add('active');
        dots[index].classList.add('active');
        current = index;  //只显示当前的这一张
    }
    function next() { show(current + 1); }
    function prev() { show(current - 1); }

    function start() {
        if (timer) clearInterval(timer);//如果有旧的定时器，先关掉
        timer = setInterval(next, 4000);//每四秒就执行一次next函数
    }

    function stop() { clearInterval(timer); }//关掉定时器

    // 绑定按钮
    if (prevBtn) prevBtn.onclick = function() { stop(); prev(); start(); };//如果有这个按钮，先停止轮播，然后到上一张，再重新开始轮播
    if (nextBtn) nextBtn.onclick = function() { stop(); next(); start(); };//同理

    // 绑定圆点
    dots.forEach((dot, i) => {
        dot.onclick = function() { stop(); show(i); start(); };
    });//和上面差不多，通过遍历的方式，点到哪个就从哪个开始

    // 鼠标悬停暂停
    const container = document.querySelector('.banner-container');
    if (container) {
        container.onmouseenter = stop;//鼠标进入这个区域，停止轮播
        container.onmouseleave = start;
    }

    // 加载图片
    fetch('http://localhost:3000/banner?type=1')
        .then(r => r.json())//r是fetch的响应对象，r.json是将响应转为JSON的方法
        .then(data => { //data是转换后的数据
            if (data.banners) {
                for (let i = 0; i < Math.min(3, data.banners.length); i++) {//Math.min(3, data.banners.length)是指选取三和实际图片数量较小的那一个
                    const img = slides[i]?.querySelector('img');//?是安全访问，不存在就不继续
                    if (img) img.src = data.banners[i].pic;
                }
            }
        })
        .catch(() => {});
    start();
})();//这个括号，是定义完立即执行的意思，好像之前一直无法实现，找了好多办法，才成功


//---- 播放器部分 ----
    const player =document.getElementById('player');
    function showPlayer(){
        player.classList.remove('player-hidden');   //删除隐藏
        player.classList.add('player-show');        //显示出来
    }
    function hidePlayer(){
        player.classList.add('player-hidden');
        player.classList.remove('player-show');
    }
    hidePlayer();  //一打开页面，先把播放器藏起来
    //控制按钮
    const playBtn =document.querySelector('.control-btn:nth-child(2)');//▶是control-btn的第二个
    let isPlaying= false;  //isplaying记录当前是否播放，false是暂停
    if(playBtn){
        playBtn.addEventListener('click',function(){
            const audio=document.getElementById('audio-player');
            if(isPlaying){
                audio.pause();//暂停音频
                this.textContent='▶';
                stopProgressUpdate();//d调用之前函数，停止进度条走动
            }else{
                audio.play();//开始播放
                this.textContent='⏸︎';
                startProgressUpdate();//进度条开始更新
            }
            isPlaying=!isPlaying;//翻转状态
        });

    }
    //  上一首/下一首
    const PrevBtn = document.querySelector('.control-btn:first-child');
    const NextBtn = document.querySelector('.control-btn:last-child');

    function playTrackByIndex() {
        if (!window.currentPlaylist || window.currentPlaylist.length === 0) return;//当前歌单存在window上，方便全局访问，没有歌单直接退
        const track = window.currentPlaylist[window.currentIndex];//目前播放的是第几首，直接从歌单列表取出这首歌
        document.querySelector('.song-title').textContent = track.name;// 利用显示歌曲信息

        if (track.artist) {
            document.querySelector('.song-artist').textContent = track.artist;//这是来自我喜欢的音乐
        } else if (track.ar) {
            document.querySelector('.song-artist').textContent = track.ar[0].name;//这是歌单详情页歌手名字
        }// 歌手（兼容两种格式）
        
        const totalTimeEl = document.querySelector('.time:last-child');
        if (track.duration) {
            totalTimeEl.textContent = track.duration;//这是来自我喜欢的音乐
        } else if (track.dt) {//dt是API返回时长，单位毫秒 1min=60000ms
            const minutes = Math.floor(track.dt / 60000);//Math.floor向下取整，去掉小数部分
            const seconds = Math.floor((track.dt % 60000) / 1000);//取余数之后转换为秒
                totalTimeEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;//这是歌单详情页的    【padStart(2, '0')不够两位，前面补0】
        }// 时长（兼容两种格式）这里好难！！！！！！！！
    
        // 显示播放详情页
        if (track.al && track.al.picUrl) {
            showPlayDetail(track.id, track.name, track.ar[0].name, track.al.picUrl);//歌单
        } else {
            showPlayDetail(track.id, track.name, track.artist, 'https://p2.music.126.net/6y-UleORITEDbvrOLV0Q8A==/5639395138885805.jpg');
        }//我喜欢
    
        //----兼容两种格式，都是因为数据格式不同----

        // 播放歌曲
        fetch(`http://localhost:3000/song/url?id=${track.id}`)
            .then(res => res.json())
            .then(data => {
                const audio = document.getElementById('audio-player');
                if (data.data && data.data[0] && data.data[0].url) {
                    audio.src = data.data[0].url;//设置音频地址
                    audio.play();
                    document.querySelector('.control-btn:nth-child(2)').textContent = '⏸︎';
                    window.isPlaying = true;
                    startProgressUpdate();
                }
            })
            .catch(err => console.log('获取播放链接失败', err));   
    showPlayer();
    }
    // 上一首
    if (PrevBtn) {
        PrevBtn.addEventListener('click', function() {
            if (window.currentPlaylist && window.currentPlaylist.length > 0) {
                window.currentIndex = (window.currentIndex - 1 + window.currentPlaylist.length) % window.currentPlaylist.length;
                //利用索引计算公式
                playTrackByIndex();
            }
        });
    }

    // 下一首
    if (NextBtn) {
        NextBtn.addEventListener('click', function() {
                if (window.currentPlaylist && window.currentPlaylist.length > 0) {
                window.currentIndex = (window.currentIndex + 1) % window.currentPlaylist.length;
                playTrackByIndex();
            }
        });
    }

    //进度条跳转
    const progressBar = document.querySelector('.progress-bar');//灰色背景条
    const progress =document.querySelector('.progress');//红色进度条
    if(progressBar){
        progressBar.addEventListener('click',function(e){
            const rect = this.getBoundingClientRect();//获取点击位置，getBoundingClientRect()是指返回这个元素的在屏幕上的大小信息和位置
            const clickX=e.clientX-rect.left;//计算过程（e.clientX是鼠标点击时，距离浏览器左边的距离；rect.left是进度条左边缘距离浏览器左边的距离）
            //clickX就是指鼠标点击的位置距离进度条的位置
            const width=rect.width;//总宽度
            const precentage=(clickX/width)*100;//计算百分比
            progress.style.width=precentage+'%';//更新进度条宽度
            const audio=document.getElementById('audio-player');
            //计算并更新新的播放时间
            if(audio&&audio.duration){
                const newTime=(precentage/100)*audio.duration;//歌曲总时长
                audio.currentTime=newTime;
                const currentTimeEl = document.querySelector('.time:first-child');
                const currentMinutes = Math.floor(newTime / 60);
                const currentSeconds = Math.floor(newTime % 60);
                currentTimeEl.textContent = `${currentMinutes}:${currentSeconds.toString().padStart(2, '0')}`;
            }
        });
    }

    //---  进度条自动更新   ---
    let progressInterval;
    function startProgressUpdate(){
        const audio=document.getElementById('audio-player');
        const progressBar=document.querySelector('.progress');
        const currentTimeEl=document.querySelector('.time:first-child');
        if(progressInterval)clearInterval(progressInterval);//如果有定时器在跑，先关掉
        progressInterval=setInterval(()=>{
            if(audio&&audio.duration&&!isNaN(audio.duration)){
                const precentage=(audio.currentTime/audio.duration)*100;//计算当前的百分比
                progressBar.style.width=precentage+'%'; //更新进度条
                const currentMinutes=Math.floor(audio.currentTime/60);
                const currentSeconds=Math.floor(audio.currentTime%60);
                currentTimeEl.textContent=`${currentMinutes}:${currentSeconds.toString().padStart(2, '0')}`;//更新时间显示
            }
        },1000);//每秒执行一次
    }
    function stopProgressUpdate(){
        clearInterval(progressInterval);
    }//停止更新的时候就清除

    //----   音量控制    ----
    const volumeSlider=document.querySelector('.volume-slider');
    const volumeBtn=document.querySelector('.volume-btn');
    const audio=document.getElementById('audio-player');
    if(volumeSlider){
        audio.volume=volumeSlider.value/100;//把音频音量设置为滑块的值
        volumeSlider.addEventListener('input',function(){//利用input拖动时实时触发
            const value=this.value;
            audio.volume=value/100;
            if(volumeBtn){
                if(value==0){
                    volumeBtn.textContent='🔇';
                }else{
                    volumeBtn.textContent='🔊';
                }
            }
        });
    }
    if(volumeBtn){
        volumeBtn.addEventListener('click',function(){
            if(volumeSlider){
                if(volumeSlider.value>0){//如果有声音，点一下变成静音
                    volumeSlider.dataset.lastVolume=volumeSlider.value;//先保存当前的音量，以后想恢复时，就返回lastvolume
                    volumeSlider.value=0;//滑块拉到0
                    audio.volume=0;//y音量设置为0
                    this.textContent='🔇';
                }else{//目前是静音
                    const lastVolume=volumeSlider.dataset.lastVolume||80;//取出上面保存的音量lastvolume，没有就取80
                    volumeSlider.value=lastVolume;
                    audio.volume=lastVolume/100;
                    this.textContent='🔊';  
                }
            }
        });
    }
    
    // ----   推荐歌单数据   ----
    async function fetchRecommendPlaylists() {
        try{
            const response = await fetch('http://localhost:3000/top/playlist?limit=8');
            const data =await response.json();
            const playlistGrid =document.getElementById('recommend-playlist-grid');
            if(!playlistGrid)return;
            playlistGrid.innerHTML='';//将里面的内容清空，准备放新的东西
            data.playlists.forEach(playlist=>{
                let playCount=formatPlayCount(playlist.playCount);//用formatPlayCount函数将1234567转换为123.4万
                const card =document.createElement('div');//创建一个元素标签
                card.className='playlist-card';
                card.innerHTML=`
                <div class="playlist-cover">
                    <img src="${playlist.coverImgUrl}" alt="${playlist.name}"
                     style="width: 100%; height: 100%; object-fit: cover; position: absolute; top: 0; left: 0;">
                    <div class="play-count">
                        <span class="play-icon">▶</span>
                        <span class="count">${playCount}</span>
                    </div>
                </div>
                <div class="playlist-info">
                    <p class="playlist-desc">${playlist.name}</p>
                </div>
            `;//填充卡片内容
            card.addEventListener('click',function(){
                showPlaylistDetail(playlist.id,playlist.name);//根据ID获取歌单详细数据
                this.classList.add('active');
                const songTitleEl = document.querySelector('.song-title');
                const songArtistEl = document.querySelector('.song-artist');//找到底部播放器要的元素
                if (songTitleEl) songTitleEl.textContent = playlist.name;
                if (songArtistEl) songArtistEl.textContent = '热门歌单';//先将这个歌单卡片的内容显示在底部播放器，之后点击里面的歌再显示歌曲和作者
            });
            playlistGrid.appendChild(card);//把卡片添加到容器里
            });
        }
        catch(error){
            console.error("获取推荐歌单失败:",error);
            const playlistGrid =document.getElementById('recommend-playlist-grid');
            if(playlistGrid){
                playlistGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #999;">加载失败，请稍后重试</div>';
            }
        }
    }
    //格式化播放次数（我上面调用的是这个函数）
    function formatPlayCount(count){
        if(count>=10000){//大于一万在转变
            return (count/10000).toFixed(1)+'万';//toFixed保留1位小数
        }
        return count;
    }
    
    //----   个性化推荐   ----（和上面同理）
    async function fetchPersonalizedPlaylists() {
        try{
            const response =await fetch('http://localhost:3000/personalized?limit=7');
            const data = await response.json();
            const playlistGrid = document.getElementById('personalized-playlist-grid');
            if(!playlistGrid)return;
            playlistGrid.innerHTML='';
            data.result.forEach(playlist =>{
                const card=document.createElement('div');
                card.className='playlist-card';
                card.innerHTML=`
                    <div class="playlist-cover">
                        <img src="${playlist.picUrl}" alt="${playlist.name}"
                         style="width:100%;height:100%; object-fit: cover; position: absolute; top: 0; left: 0;">
                        <h3 class="playlist-name">${playlist.copywriter || '为你推荐'}</h3>
                        <div class="playlist-info">
                            <p class="playlist-desc">${playlist.name}</p>
                        </div>
                    </div>
                `;
                card.addEventListener('click',function(e){
                    e.stopPropagation();
                    showPlaylistDetail(playlist.id,playlist.name);
                    this.classList.add('active');
                    const songTitleEl=document.querySelector('.song-title');
                    const songArtistEl=document.querySelector('.song-artist');
                    if(songTitleEl)songTitleEl.textContent=playlist.name;
                    if(songArtistEl)songArtistEl.textContent=playlist.copywriter ||'网易云音乐';
                });
                playlistGrid.appendChild(card);
            });
        }catch(error){
            console.error('获取个性化推荐歌单失败',error);
            const playlistGrid=document.getElementById('personalized-playlist-grid');
            if(playlistGrid){
                playlistGrid.innerHTML= '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #999;">加载失败，请稍后重试</div>';
            }
        }
    }
    fetchRecommendPlaylists();
    fetchPersonalizedPlaylists();
    
    const detailPage=document.getElementById('playlist-detail');
    const backBtn =document.querySelector('.back-btn');

    //----   歌单详情页   ----
    window.showPlaylistDetail=async function showPlaylistDetail(playlistId,playlistName){
        try{
            const response=await fetch(`http://localhost:3000/playlist/detail?id=${playlistId}`);
            const data=await response.json();
            if(data.playlist){
                const pl=data.playlist;
                document.getElementById('detail-cover').src=pl.coverImgUrl;
                document.getElementById('detail-name').textContent=pl.name;
                document.getElementById('detail-creator').textContent=`创建者:${pl.creator.nickname}`;
                document.getElementById('detail-desc').textContent=pl.description||'暂无简介';//设置歌单信息
                window.currentPlaylist=pl.tracks;//将歌单里所有歌曲（pl.tracks）存到一个全局变量里面
                window.currentIndex=0;
                const tbody=document.getElementById('song-list');
                tbody.innerHTML='';
                pl.tracks.forEach((track,index)=>{
                    const minutes=Math.floor(track.dt/60000);
                    const seconds=Math.floor((track.dt%60000)/1000);
                    const duration=`${minutes}:${seconds.toString().padStart(2, '0')}`;//编辑时长
                    const tr=document.createElement('tr');
                    tr.innerHTML=`
                        <td>${index + 1}</td>
                        <td>${track.name}</td>
                        <td>${track.ar.map(a => a.name).join('/')}</td>
                        <td>${track.al.name}</td>
                        <td>${duration}</td>
                    `;
                    tr.addEventListener('click',()=>{
                        detailPage.classList.add('detail-hidden');
                        detailPage.classList.remove('detail-show');//关闭歌单详情页
                        showPlayDetail(track.id,track.name,track.ar[0].name,track.al.picUrl);//打开播放详情页
                        document.querySelector('.song-title').textContent=track.name;
                        document.querySelector('.song-artist').textContent=track.ar[0].name;
                        const totalTimeEl=document.querySelector('.time:last-child');
                        const minutes=Math.floor(track.dt/60000);
                        const seconds=Math.floor((track.dt%60000)/1000);
                        totalTimeEl.textContent=`${minutes}:${seconds.toString().padStart(2,'0')}`;//更新总时长
                        showPlayer();
                        tbody.querySelectorAll('tr').forEach(r=>r.classList.remove('playing'));//找到表格里的所有的行
                        tr.classList.add('playing');//为当前的这一行加上playing类，这一行变红
                    });
                    tbody.appendChild(tr);
                });
                detailPage.classList.remove('detail-hidden');//移除隐藏页
                detailPage.classList.add('detail-show');//添加显示页
                detailPage.style.display = 'block';
                detailPage.style.visibility = 'visible';
                detailPage.style.opacity = '1';
                detailPage.style.zIndex = '9999';//强制显示
            }//这个也是弄了好久，才行的，才能显示详情页（好难！！！！！）
        }catch(error){
            console.error('获取歌单详情失败',error);
        }
    }
    window.showPlaylistDetail=showPlaylistDetail;
    backBtn.addEventListener('click',()=>{
        detailPage.classList.add('detail-hidden');
        detailPage.classList.remove('detail-show');
    });

    //-----搜索功能-----
    const searchInput = document.getElementById('search-input');
    const searchBtn =document.getElementById('search-btn');
    const searchDropdown =document.getElementById('search-result-dropdown');
    let searchTimer;
    async function searchMusic(keywords){
        if(!keywords.trim()){//keywords.trim()是去掉字符串前后的空格
            searchDropdown.style.display ='none';
            return;
        }
        try{
            const response = await fetch(`http://localhost:3000/search?keywords=${encodeURIComponent(keywords)}&limit=8`);
            const data = await response.json();
            if(data.result && data.result.songs){
                showSearchResults(data.result.songs,keywords);
            }else{
                searchDropdown.innerHTML='<div class="search-result-empty">没有找到相关结果</div>';
                searchDropdown.style.display ='block';
            }
        }catch(error) {
            console.error('搜索失败',error);
            searchDropdown.style.display ='none';
        }
    }
    //搜索结果函数定义
    function showSearchResults(songs,keywords){
        let html = `<div class="search-result-header">🔍 搜索 "${keywords}" 共 ${songs.length} 首</div>`;
        songs.forEach(song =>{
            const artistNames =song.artists.map(a=>a.name).join('/');//map（a=>a.name)是将每个歌手对象变成名字
            html +=`
                <div class="search-result-item" data-songid="${song.id}">
                    <div>
                        <div class="song-name">${song.name}</div>
                        <div class="artist-name">${artistNames}</div>
                    </div>
                    <span class="play-icon">▶ 播放</span>
                </div>
            `;
        });
        searchDropdown.innerHTML=html;//将生成的HTML一次性放进下拉框
        searchDropdown.style.display='block';//显示下拉框
        searchDropdown.querySelectorAll('.search-result-item').forEach((item,index) =>{
            item.addEventListener('click',function(e){
                e.stopPropagation();
                const song = songs[index];
                const songTitleEl =document.querySelector('.song-title');
                const songArtistEl =document.querySelector('.song-artist');
                if(songTitleEl)songTitleEl.textContent=song.name;
                if(songArtistEl)songArtistEl.textContent=song.artists[0].name;//更新播放器
                const totalTimeEl=document.querySelector('.time:last-child');
                const minutes=Math.floor(song.duration/60000);
                const seconds=Math.floor((song.duration%60000)/1000);
                totalTimeEl.textContent=`${minutes}:${seconds.toString().padStart(2,'0')}`;//更新时间
                if(songTitleEl)songTitleEl.textContent=song.name;
                if(songArtistEl)songArtistEl.textContent=song.artists[0].name;
            fetch(`http://localhost:3000/song/url?id=${song.id}`)
            .then(res => res.json())
            .then(data => {
                const audio = document.getElementById('audio-player');
                if (data.data && data.data[0] && data.data[0].url) {
                    audio.src = data.data[0].url;
                    audio.play();
                // 更新播放按钮状态
                    const playBtn = document.querySelector('.control-btn:nth-child(2)');
                    if (playBtn) playBtn.textContent = '⏸︎';
                    window.isPlaying = true;
                // 启动进度条
                    if (typeof startProgressUpdate === 'function') {
                        startProgressUpdate();
                    }
                }
            })
            .catch(err => console.log('获取播放链接失败', err));
                showPlayer();
                searchInput.value=song.name;
                searchDropdown.style.display='none';
            });
        });
    }
    //输入事件（防抖，防止每输入一个字，就请求1次）
    searchInput.addEventListener('input',function(){
        clearTimeout(searchTimer);
        const keywords =this.value.trim();//如果连续打字，只执行最后一次
        if(keywords===''){
            searchDropdown.style.display='none';
            return;
        }
        searchTimer=setTimeout(()=>{
            searchMusic(keywords);
        },300);//300ms执行搜索
    });

    searchBtn.addEventListener('click',function(){
        searchMusic(searchInput.value);
    });
    searchInput.addEventListener('keypress',function(e){
        if(e.key==='Enter'){
            searchMusic(this.value);
        }
    });
    document.addEventListener('click',function(e){
        if(!searchDropdown.contains(e.target)&&e.target!==searchInput){
            searchDropdown.style.display='none';
        }
    });//点击其他地方关闭下拉框
    searchInput.addEventListener('focus',function(){
        if(this.value.trim()!==''&&searchDropdown.children.length>0){
            searchDropdown.style.display='block';
        }
    });//鼠标点击输入框时，重新显示

    //----  播放详情页   ----
    const playDetail=document.getElementById('play-detail');
    const backFromPlay=document.querySelector('.back-from-play');
    async function showPlayDetail(songId,songName,artistName,coverUrl) {
        try{
            document.getElementById('play-cover').src= coverUrl || 'https://p2.music.126.net/6y-UleORITEDbvrOLV0Q8A==/5639395138885805.jpg';
            document.getElementById('play-song-title').textContent=songName;
            document.getElementById('play-song-artist').textContent=artistName;
            const lyricResponse=await fetch(`http://localhost:3000/lyric?id=${songId}`);
            const lyricData=await lyricResponse.json();
            if(lyricData.lrc&&lyricData.lrc.lyric){
                const lyrics=parseLyric(lyricData.lrc.lyric);//解析歌词，带时间戳
                displayLyrics(lyrics);//显示歌词
            }else{
                document.getElementById('lyrics-content').innerHTML= '<p class="lyric-line">暂无歌词</p >';
            }
            const audio =document.getElementById('audio-player');
            const songUrl=await getSongUrl(songId);
            if(songUrl){
                audio.src=songUrl;
                audio.play();
                startProgressUpdate();
                playBtn.textContent='⏸︎';
                isPlaying=true;
            }
            playDetail.classList.remove('detail-hidden');
            playDetail.classList.add('detail-show');//显示播放详情页
        }catch(error){
            console.error('获取播放详情失败：',error);
        }
    }
    window.showPlayDetail=showPlayDetail;

    function parseLyric(lyricStr) {//将每句歌词的时间点显示出来
        const lines = lyricStr.split('\n');//按行分割
        const lyrics = [];
        lines.forEach(line => {
            const match = line.match(/\[(\d{2}):(\d{2}\.\d{2,3})\](.*)/);//利用正则表达式\[(\d{2}):(\d{2}\.\d{2,3})\](.*)    
            //   \[匹配左中括号，(\d{2})匹配两位数字（分钟），:匹配冒号，(\d{2}\.\d{2,3})匹配两位数字+.+二至三位数字（秒，毫秒），(.*)匹配剩下的内容[歌词]
            if (match) {
                const minutes = parseInt(match[1]);
                const seconds = parseFloat(match[2]);
                const time = minutes * 60 + seconds;
                const text = match[3].trim();//如果匹配成功，第一个是分钟，2是秒，3是歌词内容
                if (text) {
                    lyrics.push({ time, text });//如果歌词不是空的，放进数组中
                }
            }
        });
        return lyrics;
    }
    async function getSongUrl(songId) {
        try{
            const response = await fetch(`http://localhost:3000/song/url?id=${songId}`);
            const data=await response.json();
            return data.data[0]?.url||null;
        }catch(error){
            console.error('获取歌曲URL失败',error);
            return null;
        }
    }
    //将歌词显示到页面上
    function displayLyrics(lyrics) {
        const container = document.getElementById('lyrics-content');//找到放歌词的容器
        if (!lyrics || lyrics.length === 0) {
            container.innerHTML = '<p class="lyric-line">纯音乐，请欣赏</p >';
            return;
        }
        container.innerHTML = lyrics.map((item, index) => 
            `<p class="lyric-line" data-index="${index}" data-time="${item.time}">${item.text}</p >`
        ).join('');
        const audio=document.getElementById('audio-player');
        function updateLyricsByTime(){
            const currentTime=audio.currentTime;
            const lines=container.querySelectorAll('.lyric-line');
            if(lines.length===0)return;
             let activeIndex = 0;
            for (let i = 0; i < lyrics.length; i++) {
                if (currentTime >= lyrics[i].time) {
                    activeIndex = i;
                }
            }//找到当前的歌词
            lines.forEach(l=>l.classList.remove('active'));//给当前歌词加高亮
            if(lines[activeIndex]){
                lines[activeIndex].classList.add('active');
                lines[activeIndex].scrollIntoView({
                    behavior:'smooth',
                    block:'center'
                });
            }
             console.log('当前时间:', currentTime.toFixed(2), '歌词:', lyrics[activeIndex]?.text);
        }
        audio.removeEventListener('timeupdate',updateLyricsByTime);
        audio.addEventListener('timeupdate',updateLyricsByTime);
        setTimeout(() => {
            const lines = container.querySelectorAll('.lyric-line');
            if (lines.length > 0) {
                lines.forEach(l => l.classList.remove('active'));
                const middleIndex = Math.min(2, lines.length - 1);
                lines[middleIndex].classList.add('active');
                lines[middleIndex].scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
            }
        }, 100);
    }//默认高亮，刚打开页面，还没开始播放，timeupdate还没触发，先默认第三行，没有三行就亮最后一行（100ms后执行）

    //点击歌词手动切换
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('lyric-line')) {
            document.querySelectorAll('.lyric-line').forEach(l => 
                l.classList.remove('active')
            );
            e.target.classList.add('active');
            e.target.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    });
    backFromPlay.addEventListener('click',()=>{            
        playDetail.classList.add('detail-hidden');
        playDetail.classList.remove('detail-show');
    });
    //歌单广场的点击
    document.getElementById('goto-square').addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll('.sidebar-item').forEach(item => {
            item.classList.remove('active');
        });
        this.classList.add('active');
        showPlaylistSquare();
        detailPage.classList.add('detail-hidden');
        playDetail.classList.add('detail-hidden');
        if (localMusicPage) localMusicPage.classList.add('detail-hidden');
    });
    //回到首页
    document.querySelectorAll('.sidebar-item').forEach(item => {
        const text = item.querySelector('.text')?.textContent;
        if (text === '推荐' || text === '发现音乐') {
            item.addEventListener('click', function(e) {
                e.preventDefault();
                document.querySelectorAll('.sidebar-item').forEach(i => {
                    i.classList.remove('active');
                });
                this.classList.add('active');
                detailPage.classList.add('detail-hidden');
                playDetail.classList.add('detail-hidden');
                if (squarePage) squarePage.classList.add('detail-hidden');
                if (localMusicPage) localMusicPage.classList.add('detail-hidden');
            });
        }
    });
    // ---- 歌单广场页面 ----
    const squarePage = document.getElementById('playlist-square');
    const backFromSquare = document.querySelector('.back-from-square');
    const squareTabs = document.querySelectorAll('.square-tab');
    const squareGrid = document.getElementById('square-playlist-grid');
    // 显示歌单广场
    function showPlaylistSquare() {
        if (detailPage) detailPage.classList.add('detail-hidden');
        if (playDetail) playDetail.classList.add('detail-hidden');
        squarePage.classList.remove('detail-hidden');
        squarePage.classList.add('detail-show');
        fetchSquarePlaylists('全部', 20);// 默认加载全部歌单
    }
    backFromSquare.addEventListener('click', () => {
        squarePage.classList.add('detail-hidden');
        squarePage.classList.remove('detail-show');
    });
    // 获取歌单广场数据
    async function fetchSquarePlaylists(category, limit = 20) {
        try {
            let url = '';  
            if (category === '全部') {
                url = `http://localhost:3000/top/playlist?limit=${limit}`;}//热门歌单接口
            else {
                url = `http://localhost:3000/search?type=1000&keywords=${encodeURIComponent(category)}&limit=${limit}`;
            } //其他分类
        const response = await fetch(url);
        const data = await response.json();
        let playlists = [];
        if (category === '全部') {
            playlists = data.playlists || [];
        } else {
            playlists = data.result?.playlists || [];
        }//根据分类，提取歌单数组
        displaySquarePlaylists(playlists);
        } catch (error) {
            console.error('获取歌单广场失败:', error);
            squareGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #999;">加载失败</div>';
        }
    }
    // 显示歌单广场
    function displaySquarePlaylists(playlists) {
        if (!squareGrid) return;
        if (playlists.length === 0) {
        squareGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #999;">暂无歌单</div>';
        return;
        }
        let html = '';
        playlists.forEach(playlist => {
        let playCount = formatPlayCount(playlist.playCount);
        let safeName = playlist.name.replace(/'/g, "\\'").replace(/"/g, '&quot;');// 处理歌单名中的特殊字符
        html += `
            <div class="playlist-card" onclick="window.showPlaylistDetail(${playlist.id}, '${safeName}')">
                <div class="playlist-cover">
                    <img src="${playlist.coverImgUrl}" alt="${playlist.name}"
                         style="width:100%; height:100%; object-fit: cover; position: absolute; top:0; left:0;">
                    <div class="play-count">
                        <span class="play-icon">▶</span>
                        <span class="count">${playCount}</span>
                    </div>
                </div>
                <div class="playlist-info">
                    <p class="playlist-desc">${playlist.name}</p >
                </div>
            </div>
        `;
    });
        squareGrid.innerHTML = html;
        console.log('歌单广场渲染完成，卡片数量：', playlists.length);
    }

    // 分类标签点击事件
    squareTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            squareTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            const category = this.textContent;//获取分类文字
            fetchSquarePlaylists(category, 20);//加载到对应的分类歌单
        });
    });

    // 给侧边栏的"歌单广场"添加点击事件
    document.getElementById('goto-square')?.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
    // 移除其他激活状态
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
    });
    // 当前项激活
    this.classList.add('active');
    // 显示歌单广场
    showPlaylistSquare();
});


// ---- 我喜欢的音乐 ----
    const favoritePage = document.getElementById('favorite-music');
    const backFromFavorite = document.querySelector('.back-from-favorite');
    const favoriteList = document.getElementById('favorite-song-list');
    const favoriteTotal = document.getElementById('favorite-total');

// 喜欢列表（存在localStorage）
    let favoriteSongs = JSON.parse(localStorage.getItem('favoriteSongs')) || [];//localStorage是浏览器自带的小型存储器
    if (favoriteSongs.length === 0) {
        favoriteSongs = [
        { id: 418603077, name: '平凡之路', artist: '朴树', album: '猎户星座', duration: '5:30' },
        { id:317245, name: '起风了', artist: '买辣椒也用券', album: '起风了', duration: '5:15' },
        { id: 133998, name: '夜曲', artist: '周杰伦', album: '11月的萧邦', duration: '4:15' },
    ];
        localStorage.setItem('favoriteSongs', JSON.stringify(favoriteSongs));
    }//localStorage.setItem将数组转化为字符串存进去

    // 显示我喜欢的音乐
    function showFavoriteMusic() {
        if (detailPage) detailPage.classList.add('detail-hidden');
        if (playDetail) playDetail.classList.add('detail-hidden');
        if (squarePage) squarePage.classList.add('detail-hidden');
        favoritePage.classList.remove('detail-hidden');
        favoritePage.classList.add('detail-show');
        renderFavoriteSongs();
    }
    // 渲染喜欢列表
    function renderFavoriteSongs() {
        if (!favoriteList) return;    
        if (favoriteSongs.length === 0) {
            favoriteList.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:40px; color:#999;">暂无喜欢的歌曲</td></tr>';
            favoriteTotal.textContent = '0';
            return;
        }
        favoriteTotal.textContent = favoriteSongs.length;
        let html = '';
        favoriteSongs.forEach((song, index) => {
            html += `
                <tr data-songid="${song.id}">
                <td>${index + 1}</td>
                <td>${song.name}</td>
                <td>${song.artist}</td>
                <td>${song.album || '未知专辑'}</td>
                <td>${song.duration || '3:30'}</td>
                <td><span class="remove-btn" onclick="removeFromFavorite(${song.id})">❤️</span></td>
                </tr>
            `;
        });
        favoriteList.innerHTML = html;
    // 给歌曲行添加点击播放事件
        favoriteList.querySelectorAll('tr').forEach((row, index) => {
            row.addEventListener('click', (e) => {
                if (e.target.classList.contains('remove-btn')) return;
                const song = favoriteSongs[index];
                window.currentPlaylist=favoriteSongs;
                window.currentIndex=index;
                document.querySelector('.song-title').textContent = song.name;
                document.querySelector('.song-artist').textContent = song.artist;
                fetch(`http://localhost:3000/song/url?id=${song.id}`)
                .then(res => res.json())
                .then(data => {
                    const audio = document.getElementById('audio-player');
                    if (data.data && data.data[0] && data.data[0].url) {
                        audio.src = data.data[0].url;
                        audio.play();
                        const playBtn = document.querySelector('.control-btn:nth-child(2)');
                        if (playBtn) playBtn.textContent = '⏸︎';
                        window.isPlaying = true;
                        if (typeof startProgressUpdate === 'function') {
                            startProgressUpdate();
                        }
                    }
                })
                .catch(err => console.log('获取播放链接失败', err));
                showPlayer();
                favoriteList.querySelectorAll('tr').forEach(r => r.classList.remove('playing'));
                row.classList.add('playing');
            });
        });
    }
    // 从喜欢列表移除
    window.removeFromFavorite = function(songId) {
        favoriteSongs = favoriteSongs.filter(s => s.id !== songId);//filter是指去掉匹配的这首歌
        localStorage.setItem('favoriteSongs', JSON.stringify(favoriteSongs));//重新存回localStorage
        renderFavoriteSongs();
    }
    backFromFavorite.addEventListener('click', () => {
        favoritePage.classList.add('detail-hidden');
        favoritePage.classList.remove('detail-show');
    });
    // 给侧边栏添加点击事件
    document.querySelectorAll('.sidebar-item').forEach(item => {
        const text = item.querySelector('.text')?.textContent;
        if (text === '我喜欢的音乐') {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                showFavoriteMusic();
            });
        }
    });
    // ---- 本地音乐 （不能听哈）----
    const localPage = document.getElementById('local-music');
    const backFromLocal = document.querySelector('.back-from-local');
    const localList = document.getElementById('local-song-list');
    const localTotal = document.getElementById('local-total');

    // 本地音乐数据（静态）
    const localSongs = [
        { id: 101, name: '七里香', artist: '周杰伦', album: '七里香', duration: '4:30' },
        { id: 102, name: '青花瓷', artist: '周杰伦', album: '我很忙', duration: '4:20' },
        { id: 103, name: '稻香', artist: '周杰伦', album: '魔杰座', duration: '4:10' },
        { id: 104, name: '夜曲', artist: '周杰伦', album: '11月的萧邦', duration: '4:15' },
        { id: 105, name: '告白气球', artist: '周杰伦', album: '周杰伦的床边故事', duration: '4:35' },
        { id: 106, name: '简单爱', artist: '周杰伦', album: '范特西', duration: '4:10' },
        { id: 107, name: '晴天', artist: '周杰伦', album: '叶惠美', duration: '4:25' },
        { id: 108, name: '东风破', artist: '周杰伦', album: '叶惠美', duration: '4:30' }
    ];

    // 显示本地音乐
    function showLocalMusic() {
        if (detailPage) detailPage.classList.add('detail-hidden');
        if (playDetail) playDetail.classList.add('detail-hidden');
        if (squarePage) squarePage.classList.add('detail-hidden');
        if (favoritePage) favoritePage.classList.add('detail-hidden');
        localPage.classList.remove('detail-hidden');
        localPage.classList.add('detail-show');
        renderLocalSongs();
    }
    // 渲染本地音乐列表
    function renderLocalSongs() {
        if (!localList) return;
        if (localTotal) localTotal.textContent = localSongs.length;
        let html = '';
        localSongs.forEach((song, index) => {
            html += `
                <tr data-songid="${song.id}">
                <td>${index + 1}</td>
                <td>${song.name}</td>
                <td>${song.artist}</td>
                <td>${song.album}</td>
                <td>${song.duration}</td>
                </tr>
            `;
        });
        localList.innerHTML = html;
        // 给歌曲行添加点击播放事件
        localList.querySelectorAll('tr').forEach((row, index) => {
            row.addEventListener('click', () => {
                const song = localSongs[index];
                document.querySelector('.song-title').textContent = song.name;
                document.querySelector('.song-artist').textContent = song.artist;
                const totalTimeEl = document.querySelector('.time:last-child');
                if (totalTimeEl) totalTimeEl.textContent = song.duration;
                showPlayer();
                localList.querySelectorAll('tr').forEach(r => r.classList.remove('playing'));
                row.classList.add('playing');
            });
        });
    }
    // 返回按钮
    if (backFromLocal) {
        backFromLocal.addEventListener('click', () => {
            localPage.classList.add('detail-hidden');
            localPage.classList.remove('detail-show');
        });
    }
    // 给侧边栏添加点击事件
    document.querySelectorAll('.sidebar-item').forEach(item => {
        const text = item.querySelector('.text')?.textContent;
        if (text === '本地音乐') {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                showLocalMusic();
            });
        }
    });
});
