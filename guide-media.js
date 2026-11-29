/* 实拍素材与原始出处。更换素材时保留适用机型或画面范围。 */
(() => {
  const photo = (title, slug) => ({title, url:`https://www.pexels.com/photo/${slug}/`});
  const bili = (title, owner, bvid, cid, note) => ({
    title, owner, bvid, cid, note, url:`https://www.bilibili.com/video/${bvid}/`
  });
  const clip = (title, slug, file, note) => ({
    title, owner:'Pexels', file, note, url:`https://www.pexels.com/video/${slug}/`
  });
  const detergentSlug = 'pouring-detergent-into-washing-machine-drawer-36017453';

  window.GUIDE_MEDIA = {
    photos: {
      'fridge-interior': photo('冰箱内的搁板与食材', 'a-photo-inside-a-fridge-9097036'),
      'fridge-clean': photo('用软布擦拭冰箱外门', 'close-up-of-person-cleaning-refrigerator-5591927'),
      'fridge-door': photo('打开冰箱门时的箱体与门架', 'a-woman-opening-a-fridge-8805274'),
      'fridge-control': {
        title:'冰箱温控面板参考',
        url:'https://freebie.photography/home/slides/fridge_controller.htm',
        credit:'freebie.photography',
        license:'https://creativecommons.org/licenses/by/3.0/'
      },
      'ac-head': photo('壁挂空调室内机与出风口', 'wall-mounted-air-conditioner-in-modern-interior-38788452'),
      'ac-remote': photo('空调遥控器的屏幕和按键', 'remote-control-of-air-conditioner-25525671'),
      'washer-controls': photo('滚筒洗衣机的旋钮和显示屏', 'person-using-washing-machine-5591460'),
      'washer-drum': photo('滚筒洗衣机门内的衣物', 'close-up-of-washing-machine-8774382'),
      'washer-loading': photo('往滚筒内放入衣物', 'person-putting-clothes-in-a-washing-machine-4440652'),
      'detergent-drawer': {
        title:'滚筒洗衣机洗涤剂抽屉',
        url:`https://www.pexels.com/video/${detergentSlug}/`
      }
    },
    videos: {
      'fridge-cooling': bili('冰箱不制冷排查', '创维冰洗', 'BV1Gh4y1m7eu', 1252714911, '创维冰箱示范，面板和风口位置可能不同。'),
      'fridge-noise': bili('冰箱有噪音怎么排查', '创维冰洗', 'BV16N4y1R7Z6', 1252712796, '创维冰箱示范，可参考声音和摆放位置的检查。'),
      'fridge-door': clip('打开冰箱门，观察贴合位置', 'empty-refrigerator-with-open-doors-close-up-34572307', 'fridge-open', '实拍展示门边与箱体，门封的检查按下方步骤。'),
      'fridge-water': bili('冰箱冷藏室结冰排查', '创维冰洗', 'BV1Nj411m7sB', 1252711448, '创维冰箱示范，聚焦冷藏室结冰。'),
      'fridge-temp': bili('在门外面板调节冰箱温度', 'bzljtj71119', 'BV1LNwbz8Ep1', 36695704194, '海尔 478 系列面板示范，按键布局随型号变化。'),
      'fridge-storage': bili('冰箱食材分区收纳实拍', '蒜蒜蒜了八', 'BV1oNtfeQEaD', 25670589672, '收纳实例，食材存放温度以包装要求为准。'),
      'fridge-clean': bili('实拍清洗冰箱搁板与内壁', '阿喜喜-', 'BV1vG4y1Q7Xb', 981992574, '家庭清洁实例。断电、转移食材等准备见下方步骤。'),
      'ac-remote': bili('美的空调遥控器按键讲解', 'utamfu23973', 'BV1b6K3zjE3H', 30670850135, '美的遥控器示范，键位随型号变化。'),
      'ac-drip': bili('观察空调内机出风口漏水', '阿兵电器维修', 'BV1D54y1J7Ax', 362103279, '可对照滴水位置。视频内的拆机检修由师傅处理。'),
      'ac-filter': bili('美的壁挂空调滤网清洗', '是倾风呀', 'BV1HY4y1V7Dx', 733082030, '美的壁挂机型示范，清洗前先关机断电。'),
      'laundry-drain': bili('滚筒洗衣机的排水管布置', '创维冰洗', 'BV1CX4y1j7kv', 1216775031, '安装实拍，可对照外露排水管的走向。'),
      'laundry-shake': bili('滚筒脱水时的抖动和声音', '火火好物', 'BV1A642137CL', 1428763187, 'LG 滚筒的脱水现象记录。'),
      'laundry-door': clip('观察滚筒洗衣机的面板和机门', 'person-operating-a-washing-machine-5592544', 'washer-controls', '实拍展示面板和机门，门锁指示因机型而异。'),
      'laundry-drum': clip('在滚筒洗衣机面板上选程序', 'person-operating-a-washing-machine-5592544', 'washer-controls', '实拍展示面板操作。自洁程序的名称、入口随型号变化。'),
      'laundry-sort': clip('将分好的衣物放进滚筒', 'woman-putting-clothes-in-a-washing-machine-8756882', 'washer-loading', '实拍展示装筒；衣物分类和程序选择见下方步骤。'),
      'laundry-detergent': clip('洗衣液倒入洗涤剂抽屉', detergentSlug, 'washer-detergent', '投放动作实拍，具体投放格以抽屉标记为准。'),
      'detergent-compartments': bili('三格洗涤剂盒用法', '创维冰洗', 'BV14V4y1t7kS', 1204191541, '创维三格投放盒示范。')
    },
    guides: {
      'fridge-cooling': {video:'fridge-cooling', photos:{2:'fridge-interior', 3:'fridge-door'}},
      'fridge-noise': {video:'fridge-noise', photos:{3:'fridge-interior'}},
      'fridge-door': {video:'fridge-door', photos:{1:'fridge-door'}},
      'fridge-water': {video:'fridge-water', photos:{2:'fridge-door'}},
      'fridge-temp': {video:'fridge-temp', photos:{1:'fridge-control', 3:'fridge-interior'}},
      'fridge-storage': {video:'fridge-storage', photos:{2:'fridge-interior', 3:'fridge-door'}},
      'fridge-clean': {video:'fridge-clean', photos:{3:'fridge-clean'}},
      'ac-cooling': {video:'ac-remote', photos:{1:'ac-remote', 2:'ac-head'}},
      'ac-drip': {video:'ac-drip', photos:{2:'ac-head'}},
      'ac-smell': {video:'ac-filter', photos:{2:'ac-head'}},
      'ac-remote': {video:'ac-remote', photos:{1:'ac-remote', 3:'ac-head'}},
      'ac-filter': {video:'ac-filter', photos:{1:'ac-head'}},
      'ac-mode': {video:'ac-remote', photos:{1:'ac-remote'}},
      'ac-season': {video:'ac-filter', photos:{1:'ac-head', 3:'ac-remote'}},
      'laundry-drain': {video:'laundry-drain', photos:{1:'washer-controls'}},
      'laundry-shake': {video:'laundry-shake', photos:{2:'washer-drum'}},
      'laundry-door': {video:'laundry-door', photos:{1:'washer-controls', 2:'washer-drum'}},
      'laundry-foam': {video:'laundry-detergent', photos:{3:'washer-drum'}, relatedVideo:'detergent-compartments'},
      'laundry-drum': {video:'laundry-drum', photos:{3:'washer-controls'}, related:{title:'LG 筒自洁视频教程', url:'https://www.lg.com/us/support/help-library/lg-washer-how-to-tub-clean-front-load-and-top-load-washing-machines-CT10000010-20150635948425'}},
      'laundry-sort': {video:'laundry-sort', photos:{3:'washer-loading', 4:'washer-controls'}},
      'laundry-detergent': {video:'laundry-detergent', photos:{1:'detergent-drawer'}, relatedVideo:'detergent-compartments'}
    }
  };

})();
