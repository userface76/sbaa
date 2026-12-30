export type Entry = {id:string;kind:string;data:Record<string,any>;updatedAt?:number};
export const seed:Entry[] = [
 ...Array.from({length:38},(_,i)=>({id:`cohort-${i+1}`,kind:'cohort',data:{cohort:i+1,title:`${i+1}기 동문회`,description:'배움으로 만나, 삶의 동반자가 되다. 기수의 소식과 소중한 추억을 나누는 공간입니다.',example:true}})),
 {id:'notice-1',kind:'notice',data:{title:'시브아 총동문회, 새로운 연결을 시작합니다',category:'총동문회 소식',date:'2026-12-29',body:'1기부터 38기까지 모든 동문이 함께할 온라인 공간을 준비하고 있습니다. 기수별 소식과 활동을 이곳에서 만나보세요.\n\n이 글은 화면 구성을 위한 예시입니다. 확정된 공지로 수정해 주세요.',example:true,pinned:true}},
 {id:'notice-2',kind:'notice',data:{title:'기수별 회장·부회장 및 회원 정보 등록 안내',category:'회원 안내',date:'2026-12-28',body:'각 기수의 대표와 회원 소개를 등록할 수 있습니다. 이름, 사진, 소개와 공개 동의를 확인한 뒤 관리 메뉴에서 입력해 주세요.',example:true}},
 {id:'notice-3',kind:'notice',data:{title:'우리 기수의 이야기를 들려주세요',category:'커뮤니티',date:'2026-12-27',body:'정기 모임부터 나눔 활동까지, 동문 여러분의 따뜻한 이야기를 기다립니다.',example:true}},
 {id:'event-1',kind:'event',data:{title:'새로운 시작, 신년 동문 만남',category:'총동문회',date:'2027-01-15',time:'18:00',location:'장소 협의 중',body:'서로의 안부를 나누고 새로운 한 해를 함께 그려보는 시간입니다. 일정과 장소는 가안이며 확정 후 안내합니다.',example:true}},
 {id:'event-2',kind:'event',data:{title:'함께 걷는 서울, 문화 산책',category:'문화·교류',date:'2027-01-23',time:'10:00',location:'서울 일대 · 가안',body:'동문과 함께 도시의 문화와 이야기를 만납니다. 참여 신청은 예시 접수로 저장됩니다.',example:true}},
 {id:'event-3',kind:'event',data:{title:'경험을 나누는 시브아 인사이트',category:'배움·성장',date:'2027-02-05',time:'14:00',location:'장소 협의 중',body:'다양한 분야의 경험을 나누는 동문 교류 프로그램 가안입니다.',example:true}},
 {id:'gallery-1',kind:'gallery',data:{title:'배움으로 이어지는 우리',category:'사진',image:'/assets/learning.jpg',body:'동문 교류 활동을 표현한 예시 이미지입니다.',date:'2026-12-29',example:true}},
 {id:'gallery-2',kind:'gallery',data:{title:'함께 걷고, 함께 웃는 날',category:'사진',image:'/assets/walk.jpg',body:'문화 산책을 표현한 예시 이미지입니다.',date:'2026-12-28',example:true}},
 {id:'gallery-3',kind:'gallery',data:{title:'우리의 다음 무대',category:'사진',image:'/assets/city.jpg',body:'새로운 도약을 표현한 예시 이미지입니다.',date:'2026-12-27',example:true}},
 {id:'post-1',kind:'post',data:{title:'36기 동문 여러분, 반갑습니다',cohort:36,author:'36기 운영진 · 예시',body:'우리 기수의 소식과 사진을 함께 나누어 주세요. 새로운 온라인 만남을 시작합니다.',date:'2026-12-29',example:true}},
 {id:'post-2',kind:'post',data:{title:'모임 사진을 함께 모아보아요',cohort:38,author:'38기 운영진 · 예시',body:'소중한 추억을 나눌 기수별 공간이 준비되었습니다.',date:'2026-12-28',example:true}},
];
