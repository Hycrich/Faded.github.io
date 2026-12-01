<div class="faded-home" data-theme="light">

<header class="faded-nav">
  <a class="faded-brand" href="./" aria-label="回到首页"><span class="faded-brand__mark">✦</span><span>Faded</span></a>
  <p class="faded-nav__note">PERSONAL ARCHIVE · 2026</p>
  <nav class="faded-nav__links" aria-label="主导航">
    <a href="Notes/Computer_System_I/">Notes</a><a href="tutorials/">Tutorials</a><a href="Projects/IPaper/">Projects</a><a href="blog/">Blog</a><a href="about/">About</a>
  </nav>
  <button class="theme-toggle" type="button" data-theme-toggle aria-label="切换深色模式"><span class="theme-bouquet" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="theme-face" aria-hidden="true">◐</span></button>
</header>

<main>
  <section class="park-visit" aria-labelledby="park-title">
    <canvas tabindex="0" aria-label="火星演唱会园区第一人称视图，WASD 移动，上方向键上升，下方向键下降，移动鼠标环顾，Esc 退出"></canvas>
    <div class="park-hud">
      <h2 class="park-title" id="park-title">火星演唱会</h2>
      <div class="park-actions">
        <button type="button" class="park-enter" disabled>进入漫游</button>
        <p class="park-hint" role="status">正在载入园区…</p>
        <a class="park-next" href="#concert-film">观看演出视频</a>
      </div>
    </div>
    <div class="park-guide" aria-label="漫游操作提示">
      <span><kbd>WASD</kbd> 移动</span>
      <span><kbd>↑</kbd><kbd>↓</kbd> 升降</span>
      <span><kbd>Shift</kbd> 加速</span>
      <span>鼠标环顾</span>
      <span><kbd>Esc</kbd> 退出</span>
    </div>
    <div class="park-pad" aria-label="移动方向">
      <button type="button" data-move="KeyW" aria-label="前进">↑</button><button type="button" data-move="KeyA" aria-label="左移">←</button><button type="button" data-move="KeyS" aria-label="后退">↓</button><button type="button" data-move="KeyD" aria-label="右移">→</button><button type="button" data-move="ArrowUp">上升</button><button type="button" data-move="ArrowDown">下降</button>
    </div>
  </section>
  <div class="concert-film" id="concert-film">
    <video poster="assets/concert/poster.jpg" muted loop playsinline preload="none" aria-label="火星演唱会影像">
      <source src="assets/concert/mars-concert.mp4?v=original" type='video/mp4; codecs="hvc1, mp4a.40.2"'>
      <source src="assets/concert/mars-concert-avc.mp4" type="video/mp4">
    </video>
    <div class="concert-film__controls" hidden>
      <button type="button" data-film-play>播放视频</button>
      <button type="button" data-film-sound>开启声音</button>
    </div>
  </div>
  <section class="archive-intro" id="home" aria-labelledby="intro-title">
    <div class="intro-copy">
      <h1 id="intro-title"><span class="intro-opening">我们，</span><span class="intro-verse"><em>花落</em>时相遇<span class="intro-stop">。</span></span></h1>
      <p class="intro-note">这里放下正在学习的东西、做过的项目，以及那些还没来得及命名的想法。</p>
    </div>
    <img src="assets/introduction/cosmos.svg" width="520" height="400" alt="">
  </section>

  <section class="music-section reveal-on-scroll" id="faded-music">
    <div class="music-section__head"><div><p class="faded-kicker faded-kicker--light">A LITTLE MUSIC ROOM</p><h2>欢迎回家<span>。</span></h2></div><p class="music-section__hint">点击一张唱片<br>让它替你播放一小段旋律</p></div>
    <div class="album-wall" aria-label="音乐唱片墙">
      <button class="album-card album-card--01" type="button" data-tone="261.63" data-color="#ee6b55" aria-label="播放 Midnight Walk"><span class="album-cover"><i>01</i><b>midnight<br>walk</b></span><span class="album-label">MIDNIGHT WALK</span></button>
      <button class="album-card album-card--02" type="button" data-tone="293.66" data-color="#e9a23b" aria-label="播放 Sunday Light"><span class="album-cover"><i>02</i><b>sunday<br>light</b></span><span class="album-label">SUNDAY LIGHT</span></button>
      <button class="album-card album-card--03" type="button" data-tone="329.63" data-color="#82b89c" aria-label="播放 Blue Hour"><span class="album-cover"><i>03</i><b>blue<br>hour</b></span><span class="album-label">BLUE HOUR</span></button>
      <button class="album-card album-card--04" type="button" data-tone="349.23" data-color="#a887df" aria-label="播放 Small Things"><span class="album-cover"><i>04</i><b>small<br>things</b></span><span class="album-label">SMALL THINGS</span></button>
      <button class="album-card album-card--05" type="button" data-tone="392" data-color="#dd718c" aria-label="播放 New Page"><span class="album-cover"><i>05</i><b>new<br>page</b></span><span class="album-label">NEW PAGE</span></button>
      <button class="album-card album-card--06" type="button" data-tone="440" data-color="#d9bd63" aria-label="播放 Sunroom"><span class="album-cover"><i>06</i><b>sun<br>room</b></span><span class="album-label">SUNROOM</span></button>
      <button class="album-card album-card--07" type="button" data-tone="493.88" data-color="#e87453" aria-label="播放 Soft Focus"><span class="album-cover"><i>07</i><b>soft<br>focus</b></span><span class="album-label">SOFT FOCUS</span></button>
      <button class="album-card album-card--08" type="button" data-tone="523.25" data-color="#7ca6bf" aria-label="播放 Window Seat"><span class="album-cover"><i>08</i><b>window<br>seat</b></span><span class="album-label">WINDOW SEAT</span></button>
      <button class="album-card album-card--09" type="button" data-tone="587.33" data-color="#d989aa" aria-label="播放 After Rain"><span class="album-cover"><i>09</i><b>after<br>rain</b></span><span class="album-label">AFTER RAIN</span></button>
      <button class="album-card album-card--10" type="button" data-tone="659.25" data-color="#9d96df" aria-label="播放 Sunday Club"><span class="album-cover"><i>10</i><b>sunday<br>club</b></span><span class="album-label">SUNDAY CLUB</span></button>
      <button class="album-card album-card--11" type="button" data-tone="698.46" data-color="#e89b4e" aria-label="播放 First Bloom"><span class="album-cover"><i>11</i><b>first<br>bloom</b></span><span class="album-label">FIRST BLOOM</span></button>
      <button class="album-card album-card--12" type="button" data-tone="783.99" data-color="#79bca8" aria-label="播放 Slow Motion"><span class="album-cover"><i>12</i><b>slow<br>motion</b></span><span class="album-label">SLOW MOTION</span></button>
      <button class="album-card album-card--13" type="button" data-tone="880" data-color="#e57963" aria-label="播放 Apricot Sky"><span class="album-cover"><i>13</i><b>apricot<br>sky</b></span><span class="album-label">APRICOT SKY</span></button>
      <button class="album-card album-card--14" type="button" data-tone="987.77" data-color="#c593d4" aria-label="播放 Polaroid"><span class="album-cover"><i>14</i><b>polaroid</b></span><span class="album-label">POLAROID</span></button>
      <button class="album-card album-card--15" type="button" data-tone="1046.5" data-color="#d2a85d" aria-label="播放 Half Awake"><span class="album-cover"><i>15</i><b>half<br>awake</b></span><span class="album-label">HALF AWAKE</span></button>
      <button class="album-card album-card--16" type="button" data-tone="1174.66" data-color="#75a9a0" aria-label="播放 Letters"><span class="album-cover"><i>16</i><b>letters</b></span><span class="album-label">LETTERS</span></button>
      <button class="album-card album-card--17" type="button" data-tone="1318.51" data-color="#df7487" aria-label="播放 Almost Home"><span class="album-cover"><i>17</i><b>almost<br>home</b></span><span class="album-label">ALMOST HOME</span></button>
      <button class="album-card album-card--18" type="button" data-tone="1396.91" data-color="#a69bd3" aria-label="播放 Paper Boat"><span class="album-cover"><i>18</i><b>paper<br>boat</b></span><span class="album-label">PAPER BOAT</span></button>
      <button class="album-card album-card--19" type="button" data-tone="1567.98" data-color="#e4a84c" aria-label="播放 Golden Days"><span class="album-cover"><i>19</i><b>golden<br>days</b></span><span class="album-label">GOLDEN DAYS</span></button>
      <button class="album-card album-card--20" type="button" data-tone="1760" data-color="#75b5b5" aria-label="播放 See You Soon"><span class="album-cover"><i>20</i><b>see you<br>soon</b></span><span class="album-label">SEE YOU SOON</span></button>
      <button class="album-card album-card--01" type="button" data-tone="261.63" data-color="#ee6b55" aria-label="播放 Quiet Steps"><span class="album-cover"><i>21</i><b>quiet<br>steps</b></span><span class="album-label">QUIET STEPS</span></button>
      <button class="album-card album-card--02" type="button" data-tone="293.66" data-color="#e9a23b" aria-label="播放 Lemon Tree"><span class="album-cover"><i>22</i><b>lemon<br>tree</b></span><span class="album-label">LEMON TREE</span></button>
      <button class="album-card album-card--03" type="button" data-tone="329.63" data-color="#82b89c" aria-label="播放 River Bend"><span class="album-cover"><i>23</i><b>river<br>bend</b></span><span class="album-label">RIVER BEND</span></button>
      <button class="album-card album-card--04" type="button" data-tone="349.23" data-color="#a887df" aria-label="播放 Moon Paper"><span class="album-cover"><i>24</i><b>moon<br>paper</b></span><span class="album-label">MOON PAPER</span></button>
      <button class="album-card album-card--05" type="button" data-tone="392" data-color="#dd718c" aria-label="播放 Warm Linen"><span class="album-cover"><i>25</i><b>warm<br>linen</b></span><span class="album-label">WARM LINEN</span></button>
      <button class="album-card album-card--06" type="button" data-tone="440" data-color="#d9bd63" aria-label="播放 Glass Lake"><span class="album-cover"><i>26</i><b>glass<br>lake</b></span><span class="album-label">GLASS LAKE</span></button>
      <button class="album-card album-card--07" type="button" data-tone="493.88" data-color="#e87453" aria-label="播放 Peach Tea"><span class="album-cover"><i>27</i><b>peach<br>tea</b></span><span class="album-label">PEACH TEA</span></button>
      <button class="album-card album-card--08" type="button" data-tone="523.25" data-color="#7ca6bf" aria-label="播放 Cloud Atlas"><span class="album-cover"><i>28</i><b>cloud<br>atlas</b></span><span class="album-label">CLOUD ATLAS</span></button>
      <button class="album-card album-card--09" type="button" data-tone="587.33" data-color="#d989aa" aria-label="播放 Evening Mail"><span class="album-cover"><i>29</i><b>evening<br>mail</b></span><span class="album-label">EVENING MAIL</span></button>
      <button class="album-card album-card--10" type="button" data-tone="659.25" data-color="#9d96df" aria-label="播放 Night Train"><span class="album-cover"><i>30</i><b>night<br>train</b></span><span class="album-label">NIGHT TRAIN</span></button>
      <button class="album-card album-card--11" type="button" data-tone="698.46" data-color="#e89b4e" aria-label="播放 Summer Porch"><span class="album-cover"><i>31</i><b>summer<br>porch</b></span><span class="album-label">SUMMER PORCH</span></button>
      <button class="album-card album-card--12" type="button" data-tone="783.99" data-color="#79bca8" aria-label="播放 Honey Dew"><span class="album-cover"><i>32</i><b>honey<br>dew</b></span><span class="album-label">HONEY DEW</span></button>
      <button class="album-card album-card--13" type="button" data-tone="880" data-color="#e57963" aria-label="播放 Silver Tide"><span class="album-cover"><i>33</i><b>silver<br>tide</b></span><span class="album-label">SILVER TIDE</span></button>
      <button class="album-card album-card--14" type="button" data-tone="987.77" data-color="#c593d4" aria-label="播放 Violet Ink"><span class="album-cover"><i>34</i><b>violet<br>ink</b></span><span class="album-label">VIOLET INK</span></button>
      <button class="album-card album-card--15" type="button" data-tone="1046.5" data-color="#d2a85d" aria-label="播放 Rose Petals"><span class="album-cover"><i>35</i><b>rose<br>petals</b></span><span class="album-label">ROSE PETALS</span></button>
      <button class="album-card album-card--16" type="button" data-tone="1174.66" data-color="#75a9a0" aria-label="播放 Dune Song"><span class="album-cover"><i>36</i><b>dune<br>song</b></span><span class="album-label">DUNE SONG</span></button>
      <button class="album-card album-card--17" type="button" data-tone="1318.51" data-color="#df7487" aria-label="播放 Open Road"><span class="album-cover"><i>37</i><b>open<br>road</b></span><span class="album-label">OPEN ROAD</span></button>
      <button class="album-card album-card--18" type="button" data-tone="1396.91" data-color="#a69bd3" aria-label="播放 Lake House"><span class="album-cover"><i>38</i><b>lake<br>house</b></span><span class="album-label">LAKE HOUSE</span></button>
      <button class="album-card album-card--19" type="button" data-tone="1567.98" data-color="#e4a84c" aria-label="播放 Pink Moon"><span class="album-cover"><i>39</i><b>pink<br>moon</b></span><span class="album-label">PINK MOON</span></button>
      <button class="album-card album-card--20" type="button" data-tone="1760" data-color="#75b5b5" aria-label="播放 Star Map"><span class="album-cover"><i>40</i><b>star<br>map</b></span><span class="album-label">STAR MAP</span></button>
      <button class="album-card album-card--01" type="button" data-tone="261.63" data-color="#ee6b55" aria-label="播放 Morning Bell"><span class="album-cover"><i>41</i><b>morning<br>bell</b></span><span class="album-label">MORNING BELL</span></button>
      <button class="album-card album-card--02" type="button" data-tone="293.66" data-color="#e9a23b" aria-label="播放 Meadow Wind"><span class="album-cover"><i>42</i><b>meadow<br>wind</b></span><span class="album-label">MEADOW WIND</span></button>
      <button class="album-card album-card--03" type="button" data-tone="329.63" data-color="#82b89c" aria-label="播放 Sea Glass"><span class="album-cover"><i>43</i><b>sea<br>glass</b></span><span class="album-label">SEA GLASS</span></button>
      <button class="album-card album-card--04" type="button" data-tone="349.23" data-color="#a887df" aria-label="播放 Dusk Waltz"><span class="album-cover"><i>44</i><b>dusk<br>waltz</b></span><span class="album-label">DUSK WALTZ</span></button>
      <button class="album-card album-card--05" type="button" data-tone="392" data-color="#dd718c" aria-label="播放 Garden Gate"><span class="album-cover"><i>45</i><b>garden<br>gate</b></span><span class="album-label">GARDEN GATE</span></button>
      <button class="album-card album-card--06" type="button" data-tone="440" data-color="#d9bd63" aria-label="播放 Butter Cup"><span class="album-cover"><i>46</i><b>butter<br>cup</b></span><span class="album-label">BUTTER CUP</span></button>
      <button class="album-card album-card--07" type="button" data-tone="493.88" data-color="#e87453" aria-label="播放 Copper Sky"><span class="album-cover"><i>47</i><b>copper<br>sky</b></span><span class="album-label">COPPER SKY</span></button>
      <button class="album-card album-card--08" type="button" data-tone="523.25" data-color="#7ca6bf" aria-label="播放 Snow Globe"><span class="album-cover"><i>48</i><b>snow<br>globe</b></span><span class="album-label">SNOW GLOBE</span></button>
      <button class="album-card album-card--09" type="button" data-tone="587.33" data-color="#d989aa" aria-label="播放 Rain Dance"><span class="album-cover"><i>49</i><b>rain<br>dance</b></span><span class="album-label">RAIN DANCE</span></button>
      <button class="album-card album-card--10" type="button" data-tone="659.25" data-color="#9d96df" aria-label="播放 Velvet Night"><span class="album-cover"><i>50</i><b>velvet<br>night</b></span><span class="album-label">VELVET NIGHT</span></button>
      <button class="album-card album-card--11" type="button" data-tone="698.46" data-color="#e89b4e" aria-label="播放 Little Lantern"><span class="album-cover"><i>51</i><b>little<br>lantern</b></span><span class="album-label">LITTLE LANTERN</span></button>
      <button class="album-card album-card--12" type="button" data-tone="783.99" data-color="#79bca8" aria-label="播放 Amber Leaves"><span class="album-cover"><i>52</i><b>amber<br>leaves</b></span><span class="album-label">AMBER LEAVES</span></button>
      <button class="album-card album-card--13" type="button" data-tone="880" data-color="#e57963" aria-label="播放 Mint Breeze"><span class="album-cover"><i>53</i><b>mint<br>breeze</b></span><span class="album-label">MINT BREEZE</span></button>
      <button class="album-card album-card--14" type="button" data-tone="987.77" data-color="#c593d4" aria-label="播放 Lilac Lane"><span class="album-cover"><i>54</i><b>lilac<br>lane</b></span><span class="album-label">LILAC LANE</span></button>
      <button class="album-card album-card--15" type="button" data-tone="1046.5" data-color="#d2a85d" aria-label="播放 Coral Bay"><span class="album-cover"><i>55</i><b>coral<br>bay</b></span><span class="album-label">CORAL BAY</span></button>
      <button class="album-card album-card--16" type="button" data-tone="1174.66" data-color="#75a9a0" aria-label="播放 Wheat Field"><span class="album-cover"><i>56</i><b>wheat<br>field</b></span><span class="album-label">WHEAT FIELD</span></button>
      <button class="album-card album-card--17" type="button" data-tone="1318.51" data-color="#df7487" aria-label="播放 Cedar Grove"><span class="album-cover"><i>57</i><b>cedar<br>grove</b></span><span class="album-label">CEDAR GROVE</span></button>
      <button class="album-card album-card--18" type="button" data-tone="1396.91" data-color="#a69bd3" aria-label="播放 Blue Harbor"><span class="album-cover"><i>58</i><b>blue<br>harbor</b></span><span class="album-label">BLUE HARBOR</span></button>
      <button class="album-card album-card--19" type="button" data-tone="1567.98" data-color="#e4a84c" aria-label="播放 Cherry Soda"><span class="album-cover"><i>59</i><b>cherry<br>soda</b></span><span class="album-label">CHERRY SODA</span></button>
      <button class="album-card album-card--20" type="button" data-tone="1760" data-color="#75b5b5" aria-label="播放 Plum Jam"><span class="album-cover"><i>60</i><b>plum<br>jam</b></span><span class="album-label">PLUM JAM</span></button>
      <button class="album-card album-card--01" type="button" data-tone="261.63" data-color="#ee6b55" aria-label="播放 Quiet Cafe"><span class="album-cover"><i>61</i><b>quiet<br>cafe</b></span><span class="album-label">QUIET CAFE</span></button>
      <button class="album-card album-card--02" type="button" data-tone="293.66" data-color="#e9a23b" aria-label="播放 Maple Shade"><span class="album-cover"><i>62</i><b>maple<br>shade</b></span><span class="album-label">MAPLE SHADE</span></button>
      <button class="album-card album-card--03" type="button" data-tone="329.63" data-color="#82b89c" aria-label="播放 Green Ribbon"><span class="album-cover"><i>63</i><b>green<br>ribbon</b></span><span class="album-label">GREEN RIBBON</span></button>
      <button class="album-card album-card--04" type="button" data-tone="349.23" data-color="#a887df" aria-label="播放 Evening Star"><span class="album-cover"><i>64</i><b>evening<br>star</b></span><span class="album-label">EVENING STAR</span></button>
      <button class="album-card album-card--05" type="button" data-tone="392" data-color="#dd718c" aria-label="播放 Paper Kite"><span class="album-cover"><i>65</i><b>paper<br>kite</b></span><span class="album-label">PAPER KITE</span></button>
      <button class="album-card album-card--06" type="button" data-tone="440" data-color="#d9bd63" aria-label="播放 Sun Dial"><span class="album-cover"><i>66</i><b>sun<br>dial</b></span><span class="album-label">SUN DIAL</span></button>
      <button class="album-card album-card--07" type="button" data-tone="493.88" data-color="#e87453" aria-label="播放 Orange Peel"><span class="album-cover"><i>67</i><b>orange<br>peel</b></span><span class="album-label">ORANGE PEEL</span></button>
      <button class="album-card album-card--08" type="button" data-tone="523.25" data-color="#7ca6bf" aria-label="播放 Ocean Mist"><span class="album-cover"><i>68</i><b>ocean<br>mist</b></span><span class="album-label">OCEAN MIST</span></button>
      <button class="album-card album-card--09" type="button" data-tone="587.33" data-color="#d989aa" aria-label="播放 Rose Water"><span class="album-cover"><i>69</i><b>rose<br>water</b></span><span class="album-label">ROSE WATER</span></button>
      <button class="album-card album-card--10" type="button" data-tone="659.25" data-color="#9d96df" aria-label="播放 Dream Diary"><span class="album-cover"><i>70</i><b>dream<br>diary</b></span><span class="album-label">DREAM DIARY</span></button>
      <button class="album-card album-card--11" type="button" data-tone="698.46" data-color="#e89b4e" aria-label="播放 Candle Glow"><span class="album-cover"><i>71</i><b>candle<br>glow</b></span><span class="album-label">CANDLE GLOW</span></button>
      <button class="album-card album-card--12" type="button" data-tone="783.99" data-color="#79bca8" aria-label="播放 Golden Hour"><span class="album-cover"><i>72</i><b>golden<br>hour</b></span><span class="album-label">GOLDEN HOUR</span></button>
      <button class="album-card album-card--13" type="button" data-tone="880" data-color="#e57963" aria-label="播放 Willow Song"><span class="album-cover"><i>73</i><b>willow<br>song</b></span><span class="album-label">WILLOW SONG</span></button>
      <button class="album-card album-card--14" type="button" data-tone="987.77" data-color="#c593d4" aria-label="播放 Moon River"><span class="album-cover"><i>74</i><b>moon<br>river</b></span><span class="album-label">MOON RIVER</span></button>
      <button class="album-card album-card--15" type="button" data-tone="1046.5" data-color="#d2a85d" aria-label="播放 Wild Berry"><span class="album-cover"><i>75</i><b>wild<br>berry</b></span><span class="album-label">WILD BERRY</span></button>
      <button class="album-card album-card--16" type="button" data-tone="1174.66" data-color="#75a9a0" aria-label="播放 Woven Straw"><span class="album-cover"><i>76</i><b>woven<br>straw</b></span><span class="album-label">WOVEN STRAW</span></button>
      <button class="album-card album-card--17" type="button" data-tone="1318.51" data-color="#df7487" aria-label="播放 Fireside Chat"><span class="album-cover"><i>77</i><b>fireside<br>chat</b></span><span class="album-label">FIRESIDE CHAT</span></button>
      <button class="album-card album-card--18" type="button" data-tone="1396.91" data-color="#a69bd3" aria-label="播放 Blue Note"><span class="album-cover"><i>78</i><b>blue<br>note</b></span><span class="album-label">BLUE NOTE</span></button>
      <button class="album-card album-card--19" type="button" data-tone="1567.98" data-color="#e4a84c" aria-label="播放 Blush Sky"><span class="album-cover"><i>79</i><b>blush<br>sky</b></span><span class="album-label">BLUSH SKY</span></button>
      <button class="album-card album-card--20" type="button" data-tone="1760" data-color="#75b5b5" aria-label="播放 Indigo Sea"><span class="album-cover"><i>80</i><b>indigo<br>sea</b></span><span class="album-label">INDIGO SEA</span></button>
      <button class="album-card album-card--01" type="button" data-tone="261.63" data-color="#ee6b55" aria-label="播放 City Lights"><span class="album-cover"><i>81</i><b>city<br>lights</b></span><span class="album-label">CITY LIGHTS</span></button>
      <button class="album-card album-card--02" type="button" data-tone="293.66" data-color="#e9a23b" aria-label="播放 Apple Cider"><span class="album-cover"><i>82</i><b>apple<br>cider</b></span><span class="album-label">APPLE CIDER</span></button>
      <button class="album-card album-card--03" type="button" data-tone="329.63" data-color="#82b89c" aria-label="播放 Hidden Cove"><span class="album-cover"><i>83</i><b>hidden<br>cove</b></span><span class="album-label">HIDDEN COVE</span></button>
      <button class="album-card album-card--04" type="button" data-tone="349.23" data-color="#a887df" aria-label="播放 Lavender Hill"><span class="album-cover"><i>84</i><b>lavender<br>hill</b></span><span class="album-label">LAVENDER HILL</span></button>
      <button class="album-card album-card--05" type="button" data-tone="392" data-color="#dd718c" aria-label="播放 Soft Echo"><span class="album-cover"><i>85</i><b>soft<br>echo</b></span><span class="album-label">SOFT ECHO</span></button>
      <button class="album-card album-card--06" type="button" data-tone="440" data-color="#d9bd63" aria-label="播放 Lemon Cake"><span class="album-cover"><i>86</i><b>lemon<br>cake</b></span><span class="album-label">LEMON CAKE</span></button>
      <button class="album-card album-card--07" type="button" data-tone="493.88" data-color="#e87453" aria-label="播放 Warm Bricks"><span class="album-cover"><i>87</i><b>warm<br>bricks</b></span><span class="album-label">WARM BRICKS</span></button>
      <button class="album-card album-card--08" type="button" data-tone="523.25" data-color="#7ca6bf" aria-label="播放 Cloud Nine"><span class="album-cover"><i>88</i><b>cloud<br>nine</b></span><span class="album-label">CLOUD NINE</span></button>
      <button class="album-card album-card--09" type="button" data-tone="587.33" data-color="#d989aa" aria-label="播放 Satin Bow"><span class="album-cover"><i>89</i><b>satin<br>bow</b></span><span class="album-label">SATIN BOW</span></button>
      <button class="album-card album-card--10" type="button" data-tone="659.25" data-color="#9d96df" aria-label="播放 Twilight Bus"><span class="album-cover"><i>90</i><b>twilight<br>bus</b></span><span class="album-label">TWILIGHT BUS</span></button>
      <button class="album-card album-card--11" type="button" data-tone="698.46" data-color="#e89b4e" aria-label="播放 Last Stop"><span class="album-cover"><i>91</i><b>last<br>stop</b></span><span class="album-label">LAST STOP</span></button>
      <button class="album-card album-card--12" type="button" data-tone="783.99" data-color="#79bca8" aria-label="播放 Kitchen Light"><span class="album-cover"><i>92</i><b>kitchen<br>light</b></span><span class="album-label">KITCHEN LIGHT</span></button>
      <button class="album-card album-card--13" type="button" data-tone="880" data-color="#e57963" aria-label="播放 Porch Swing"><span class="album-cover"><i>93</i><b>porch<br>swing</b></span><span class="album-label">PORCH SWING</span></button>
      <button class="album-card album-card--14" type="button" data-tone="987.77" data-color="#c593d4" aria-label="播放 Sleepy Town"><span class="album-cover"><i>94</i><b>sleepy<br>town</b></span><span class="album-label">SLEEPY TOWN</span></button>
      <button class="album-card album-card--15" type="button" data-tone="1046.5" data-color="#d2a85d" aria-label="播放 Silk Thread"><span class="album-cover"><i>95</i><b>silk<br>thread</b></span><span class="album-label">SILK THREAD</span></button>
      <button class="album-card album-card--16" type="button" data-tone="1174.66" data-color="#75a9a0" aria-label="播放 Honey Toast"><span class="album-cover"><i>96</i><b>honey<br>toast</b></span><span class="album-label">HONEY TOAST</span></button>
      <button class="album-card album-card--17" type="button" data-tone="1318.51" data-color="#df7487" aria-label="播放 Ember Glow"><span class="album-cover"><i>97</i><b>ember<br>glow</b></span><span class="album-label">EMBER GLOW</span></button>
      <button class="album-card album-card--18" type="button" data-tone="1396.91" data-color="#a69bd3" aria-label="播放 Star Ferry"><span class="album-cover"><i>98</i><b>star<br>ferry</b></span><span class="album-label">STAR FERRY</span></button>
      <button class="album-card album-card--19" type="button" data-tone="1567.98" data-color="#e4a84c" aria-label="播放 Night Bloom"><span class="album-cover"><i>99</i><b>night<br>bloom</b></span><span class="album-label">NIGHT BLOOM</span></button>
      <button class="album-card album-card--20" type="button" data-tone="1760" data-color="#75b5b5" aria-label="播放 Home Again"><span class="album-cover"><i>100</i><b>home<br>again</b></span><span class="album-label">HOME AGAIN</span></button>
    </div>
    <div class="music-status" aria-live="polite"><span class="music-status__dot"></span><span data-music-status>还没有选择唱片</span></div><span class="faded-butterfly" aria-hidden="true"><span>꧁</span><b>butterfly</b></span>
  </section>

  <section class="faded-routes reveal-on-scroll" id="faded-routes">
    <div class="faded-routes__head"><p class="faded-kicker">FIND YOUR WAY IN</p><h2>从这里开始。</h2></div>
    <div class="route-grid">
      <a class="route-card route-card--tutorials" href="tutorials/"><span class="route-card__number">01</span><span class="route-card__flower">✿</span><h3>Tutorials</h3><p>把一次次搭建、调试和解决问题的过程留下来。</p><span class="route-card__link">进入教程 ↗</span></a>
      <a class="route-card route-card--notes" href="Notes/Computer_System_I/"><span class="route-card__number">02</span><span class="route-card__flower">✦</span><h3>Notes</h3><p>大学课程的学习笔记与资料，欢迎大家使用。</p><span class="route-card__link">翻开笔记 ↗</span></a>
      <a class="route-card route-card--projects" href="Projects/IPaper/"><span class="route-card__number">03</span><span class="route-card__flower">✺</span><h3>Projects</h3><p>应用开发、概念产品和美术设计，都在这里汇总。</p><span class="route-card__link">查看项目 ↗</span></a>
      <a class="route-card route-card--blog" href="blog/"><span class="route-card__number">04</span><span class="route-card__flower">❋</span><h3>Blog</h3><p>分享音乐、阅读和生活里没有熄灭的信号。</p><span class="route-card__link">阅读 Blog ↗</span></a>
      <a class="route-card route-card--about" href="about/"><span class="route-card__number">05</span><span class="route-card__flower">✷</span><h3>About</h3><p>认识这座小宇宙的建造者，也欢迎留下你的信号。</p><span class="route-card__link">关于 Faded ↗</span></a>
    </div>
  </section>
</main>

<footer class="faded-footer"><span>FADED / KEEP BLOOMING</span><span>Made with curiosity, notes and a little starlight.</span></footer>

</div>
