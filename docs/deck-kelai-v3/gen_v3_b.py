from gen_common import *


def p10():
    els = HF("04 / 能力模型", "模型体检：15/16 个能力点已落任务，3 处断点待修",
             "模型能体检，才说明它可运行；覆盖率和缺口要一起看。", title_size=26)
    stats = [("15/16", "能力点已映射场景任务"), ("14/16", "能力点已有考核方式"), ("11/12", "技能点已有考核"), ("11/12", "技能点有知识支撑")]
    for i, (v, l) in enumerate(stats):
        x = 64 + i * 288
        els.append(R(x, 168, 272, 100, TINT, shape="roundRect"))
        els.append(T(x + 20, 182, 232, 40, v, 28, PRIMARY, True, "Helvetica Neue"))
        els.append(T(x + 20, 238, 232, 24, l, 10, MUTED))
    issues = [
        ("断点 1", "cp-plan 分析计划制定", "已有同名技能点 sp-scope-plan，但未勾选支撑能力点，图谱缺边。", "补 abilityPointIds"),
        ("断点 2", "sp-report-next 下一步建议", "技能点没有考核方式，无法判断学生是否掌握。", "补 assessmentMethod"),
        ("断点 3", "知识关联缺失", "同一技能点没有知识点支撑，容易变成纯操作演示。", "补 knowledgeLinks"),
    ]
    for i, (tag, title, detail, fix) in enumerate(issues):
        x = 64 + i * 384
        els.append(R(x, 296, 352, 170, TINT, shape="roundRect"))
        els.append(T(x + 24, 314, 304, 18, tag, 10, ACCENT, True))
        els.append(T(x + 24, 338, 304, 24, title, 12.5, INK, True))
        els.append(T(x + 24, 368, 304, 54, detail, 9.5, MUTED, False, line=140))
        els.append(T(x + 24, 428, 304, 18, "修复：" + fix, 9.5, PRIMARY, True))
    els += BAND("15/16 是覆盖率，不是质量指标；体检只能发现结构缺口，不能判断教师教得好不好、学生是否真正掌握。", y=500)
    els += FOOT(10)
    return page(10, "模型体检：15/16 个能力点已落任务，3 处断点待修", "data", "kpi_cards_row", WHITE, els,
                "能力模型覆盖率与三处结构断点。", [])


def p11():
    els = HF("04 / 能力模型", "银行四个场景任务：四份交付物、一套量规",
             "场景不是案例故事，是四个可交付、可评审、可回填证据的场景任务。", title_size=26)
    rows = [
        ("T1 确认报障", "20", "时间窗说明、影响对象清单", "成果提交并通过评审；量规必填项无缺项"),
        ("T2 绘制链路", "25", "链路图，标出采集点与不可见节点", "成果提交并通过评审；证据时间窗一致"),
        ("T3 对比会话", "30", "基线对比表、一页式判断；必交 wait/retry", "必做测评完成；证据时间窗一致"),
        ("T4 提交复盘", "25", "报告：现象、证据、判断、边界、下一步", "成果提交并通过评审；报告含边界与下一步"),
    ]
    els += TABLE(64, 170, [220, 100, 360, 472],
                 ["任务", "权重", "交付物", "通过条件"], rows,
                 row_h=74, font=9.5)
    els.append(R(64, 524, 1152, 78, TINT, shape="roundRect"))
    els.append(T(88, 538, 1104, 20, "示例：林知远", 10, PRIMARY, True))
    els.append(T(88, 560, 1104, 34, "T1-T3 通过，98/94/90，已完成部分加权 93；T4 未提交，场景完成度 3/4，不能进入认定。证据回填 cp-wait-app 的是 wait 和 retry。", 10, MUTED, False, line=140))
    els.append(T(64, 630, 1080, 20, "过程分只计已通过任务；认定分要求全部必选任务通过，未通过或未提交不得进入认定。", 10.5, PRIMARY, True))
    els += FOOT(11)
    return page(11, "银行四个场景任务：四份交付物、一套量规", "content", "timeline_horizontal", WHITE, els,
                "银行四个场景任务的权重、交付物、通过条件与评分示例。", [])


def p12():
    els = HF("04 / 能力模型", "课程与教材：4 章对应 4 个任务，各自有版本",
             "课程解决学习顺序和场景任务，教材解决同一顺序上的概念、方法和复盘；两者分开管理。", title_size=25)
    els.append(R(64, 180, 552, 400, TINT, shape="roundRect"))
    els.append(T(88, 200, 504, 18, "课程 course-0", 11, PRIMARY, True))
    els.append(T(88, 226, 504, 28, "4 章对应 4 个场景任务", 17, INK, True))
    chapters = [
        ("第 1 章", "业务问题与学习目标", "对应 bank-task-1"),
        ("第 2 章", "协议分层与五元组", "对应 bank-task-2"),
        ("第 3 章", "样本会话核查", "对应 bank-task-3；用 47 秒证据"),
        ("第 4 章", "实操与复盘", "对应 bank-task-4；说明数据库未采集"),
    ]
    for i, (ch, title, detail) in enumerate(chapters):
        y = 280 + i * 66
        els.append(T(88, y, 100, 22, ch, 10, PRIMARY, True))
        els.append(T(188, y - 2, 404, 24, title, 12.5, INK, True))
        els.append(T(188, y + 22, 404, 20, detail, 9.5, MUTED))
    els.append(R(664, 180, 552, 400, DEEP, shape="roundRect"))
    els.append(T(688, 200, 504, 18, "教材《流量分析方法与实战》", 11, LIGHT, True))
    els.append(T(688, 226, 504, 28, "3 章，版本 KL-TB-2026-001", 17, WHITE, True))
    tch = [
        ("第 1 章", "从业务问题到流量证据"),
        ("第 2 章", "协议分层与五元组"),
        ("第 3 章", "证据组织与复盘表达"),
        ("配套", "每章 2—3 个素材；目录、正文、素材、版本与审核"),
    ]
    for i, (ch, title) in enumerate(tch):
        y = 286 + i * 66
        els.append(T(688, y, 100, 22, ch, 10, LIGHT, True))
        els.append(T(788, y - 2, 404, 44, title, 12, PALE2, False, line=140))
    els.append(T(688, 526, 504, 34, "课程与教材各自有版本；教材不替代课程，也不承载任务评分。", 9.5, LIGHT, False, line=140))
    els += BAND("课程和教材分开管理，教材改版才不会打断课程，教师才能组课。", y=610)
    els += FOOT(12)
    return page(12, "课程与教材：4 章对应 4 个任务，各自有版本", "content", "two_column_comparison", WHITE, els,
                "课程四章与教材三章的结构、版本与分工。", [])


def p13():
    els = HF("05 / 评价与证书", "四类证书、四个签发主体；CSNA 是科来厂商认证",
             "证书是外部认可，岗位认定是校内结论；两者可以互证，不能互相替代。", title_size=26)
    rows = [
        ("平台认证", "平台运营方", "平台学习与能力认定记录", "证明平台内学习结果"),
        ("行业认证", "行业能力认证机构", "行业能力证书", "证明行业通用能力"),
        ("企业认证", "企业", "CSNA（科来厂商认证）", "证明企业产品或岗位能力"),
        ("职业技能等级", "职业技能等级评价机构", "职业技能等级证书", "对接 1+X 与社会评价"),
    ]
    els += TABLE(64, 170, [170, 300, 360, 322],
                 ["证书类型", "签发主体", "例子", "用途"], rows,
                 row_h=66, font=10)
    flow = ["学生报名", "院校审核", "平台训练/考务", "发证机构命题/监督/编号", "异常复核"]
    for i, step in enumerate(flow):
        x = 64 + i * 232
        els.append(R(x, 480, 216, 38, PALE, shape="roundRect"))
        els.append(T(x + 6, 489, 204, 20, step, 9.5, PRIMARY, True, align="center"))
    els += BAND("CSNA 等级、报考条件与合格线以科来当期公告为准；平台不公布未核实的合格线，不承诺报班即获证。", y=560)
    els += FOOT(13)
    return page(13, "四类证书、四个签发主体；CSNA 是科来厂商认证", "content", "three_column_cards", WHITE, els,
                "四类证书的签发主体、用途与发证流程。", [])


def p14():
    els = HF("05 / 评价与证书", "学生画像与能力图谱：两个页签，两套证据口径",
             "画像聚合全部已通过场景，能力图谱只统计当前教学模型；不把未覆盖维度按 0 分混入。", title_size=25)
    els.append(R(64, 180, 552, 400, TINT, shape="roundRect"))
    els.append(T(88, 200, 504, 18, "画像报告", 11, PRIMARY, True))
    els.append(T(88, 226, 504, 28, "看全部已通过场景", 17, INK, True))
    report = ["六维雷达 + 班级均值；六维只作评价视角", "场景进度 done/total", "近期证据：任务、作品、评审意见、时间", "证书与认定状态"]
    for i, line in enumerate(report):
        els.append(T(88, 280 + i * 54, 504, 40, "· " + line, 10.5, MUTED, False, line=140))
    els.append(T(88, 508, 504, 34, "示例：银行场景 3/4；11 个能力点有任务证据；4 个待证据。", 9.5, PRIMARY, True, line=140))
    els.append(R(664, 180, 552, 400, DEEP, shape="roundRect"))
    els.append(T(688, 200, 504, 18, "能力图谱", 11, LIGHT, True))
    els.append(T(688, 226, 504, 28, "按岗位—能力—任务组织", 17, WHITE, True))
    graph = ["3D 知识图谱，可旋转、缩放、点节点", "节点详情：当前达成、任务证据 n/m", "直接跳转场景练习", "只统计当前教学模型，未覆盖显示「未覆盖」"]
    for i, line in enumerate(graph):
        els.append(T(688, 280 + i * 54, 504, 40, "· " + line, 10.5, PALE2, False, line=140))
    els.append(T(688, 508, 504, 34, "cp-plan 显示「待补图」；复盘未提交的 4 个能力点显示「待证据」。", 9.5, LIGHT, True, line=140))
    els += BAND("画像的价值不在雷达图好看，而在每个低分都能点回一条证据或一个练习。", y=610)
    els += FOOT(14)
    return page(14, "学生画像与能力图谱：两个页签，两套证据口径", "content", "left_text_right_image", WHITE, els,
                "画像报告与能力图谱的两种视图、证据口径与示例。", [])


def p15():
    els = HF("06 / 进入日常教学", "教务服务平台：培养方案→审批→教学计划→排课",
             "平台要进日常教学，不是多一个资源站，而是接管配置与留痕；学校保留制度与教师判断的最终决定权。", title_size=25)
    steps = ["培养方案", "审批", "教学计划", "审批", "排课"]
    for i, step in enumerate(steps):
        x = 64 + i * 232
        els.append(R(x, 168, 216, 44, DEEP if i in (0, 2, 4) else PALE, shape="roundRect"))
        els.append(T(x + 6, 178, 204, 24, step, 11, WHITE if i in (0, 2, 4) else PRIMARY, True, align="center"))
        if i < 4:
            els.append(R(x + 218, 186, 10, 10, SOFT, shape="rightArrow"))
    rows = [
        ("课程 course-0", "4", "64", "课程"),
        ("课程 course-1", "3", "48", "课程"),
        ("场景 银行网点", "4", "64", "场景"),
        ("实践 SJ-001", "2", "32", "实践"),
    ]
    els += TABLE(64, 248, [340, 160, 160, 492],
                 ["RP-2026-001 条目", "学分", "学时", "类型"], rows,
                 row_h=50, font=10)
    els.append(T(64, 490, 1104, 22, "TP-2026-001 由 RP-2026-001 生成，18 周；4 条均已排课；银行场景是 1 条计划条目，内部含 4 个场景任务。", 10, MUTED))
    els.append(T(64, 518, 1104, 22, "排课同时校验班级、教师、场地三类冲突，冲突不通过不能发布；审批走院系初审、专业复核、教务终审。", 10, MUTED))
    els += BAND("3/5/3 个工作日是建议时限，不是 SLA；平台不替学校制定方案，不审学历学位，不改教师课堂判断。", y=560)
    els.append(T(1080, 684, 136, 16, "15 / 27", 9, FAINT, False, "Helvetica Neue", "right"))
    return page(15, "教务服务平台：培养方案→审批→教学计划→排课", "content", "timeline_horizontal", WHITE, els,
                "培养方案、审批、教学计划、排课的流程与示例。", [])


def p16():
    els = HF("06 / 进入日常教学", "平台做四件事、不做四件事；AI 做检索、填表、草稿",
             "边界写清楚，学校才敢把平台放进日常教学。", title_size=25)
    quads = [
        ("平台做", ["建标准：岗位拆成能力点", "建资源：场景任务、案例、教材", "跑流程：方案→计划→排课", "存证据：任务、评审、考试、报名"], TINT, INK),
        ("平台不做", ["不替代学校制度与学历学位审定", "不替代教师课堂判断", "不承诺就业", "不修改院校制度"], DEEP, WHITE),
        ("AI 能做", ["权限内找资源、查记录、定位审批", "按字段预填表单，不自动提交", "生成大纲、场景描述、报告初稿", "汇总学习与评价数据"], TINT, INK),
        ("AI 不能做", ["不替教师评价作品", "不自动提交审批", "不操作发证、发布、删除、改权限", "不越过权限读取数据"], DEEP, WHITE),
    ]
    for i, (title, items, fill, color) in enumerate(quads):
        x = 64 + (i % 2) * 600
        y = 170 + (i // 2) * 210
        els.append(R(x, y, 552, 190, fill, shape="roundRect"))
        els.append(T(x + 24, y + 18, 504, 24, title, 15, color, True))
        for j, item in enumerate(items):
            els.append(T(x + 24, y + 52 + j * 30, 504, 22, "· " + item, 10, PALE2 if fill == DEEP else MUTED))
    els += BAND("平台出具学习记录与结业凭证，不发文凭；AI 只降低操作成本，不改变责任主体。", y=610)
    els += FOOT(16)
    return page(16, "平台做四件事、不做四件事；AI 做检索、填表、草稿", "content", "two_column_comparison", WHITE, els,
                "平台与 AI 的能做/不能做边界。", [])


def p17():
    els = HF("06 / 进入日常教学", "资源发布前的五项检查：权属、编码、脱敏、版本、审批",
             "资源治理不是后台管理，而是资源能否跨院校复用、能否被审计的前提。", title_size=25)
    checks = [
        ("01", "权属", "自有/客户授权/校企共建/公开改编；未确权不进共享目录。"),
        ("02", "编码", "岗位、场景、课程、能力点统一编码；缺编码不进目录。"),
        ("03", "脱敏", "移除客户名称、地址、账号和业务标识；保留脱敏记录。"),
        ("04", "版本", "版本号、变更记录、生效时间；旧版本可追溯。"),
        ("05", "审批", "院系初审、专业复核、教务终审；驳回后从第一节点重走。"),
    ]
    for i, (num, title, detail) in enumerate(checks):
        x = 64 + i * 224
        els.append(R(x, 176, 208, 190, TINT, shape="roundRect"))
        els.append(T(x + 18, 194, 172, 18, num, 9.5, PRIMARY, True, "Helvetica Neue"))
        els.append(T(x + 18, 218, 172, 24, title, 14, INK, True))
        els.append(T(x + 18, 252, 172, 100, detail, 9.5, MUTED, False, line=140))
    els.append(R(64, 400, 1152, 94, TINT, shape="roundRect"))
    els.append(T(88, 414, 1104, 20, "两个例子", 10, PRIMARY, True))
    els.append(T(88, 436, 1104, 50, "MES 断连场景：客户授权但缺协议编号和脱敏确认，权属仍待确权，只能校内试教；技术服务工程师 KL-GW-001 已确权，可用于教学、实训、展示和招聘引用。", 10, MUTED, False, line=140))
    els += BAND("资源治理做不好，平台越开放，院校被审计的风险越大；先把权属和审批做硬，再谈共享。", y=520)
    els += FOOT(17)
    return page(17, "资源发布前的五项检查：权属、编码、脱敏、版本、审批", "content", "timeline_horizontal", WHITE, els,
                "资源发布五项检查与两个权属示例。", [])


def p18():
    els = HF("06 / 进入日常教学", "就业验证：企业看三样材料，平台不替企业录用",
             "企业不看课程表，看这个人做过什么、证据能不能复核、来了能不能上手。", title_size=26)
    items = [
        ("01", "学习记录", ["课程完成、场景任务", "考试成绩、能力点达成"]),
        ("02", "场景成果", ["任务提交、证据卡", "复盘报告、量规得分"]),
        ("03", "证书与项目", ["四类证书、产业项目经历", "投递记录"]),
    ]
    for i, (num, title, lines) in enumerate(items):
        x = 64 + i * 384
        els.append(R(x, 176, 352, 280, TINT, shape="roundRect"))
        els.append(T(x + 24, 198, 304, 18, num, 10.5, PRIMARY, True, "Helvetica Neue"))
        els.append(T(x + 24, 226, 304, 28, title, 17, INK, True))
        for j, line in enumerate(lines):
            els.append(T(x + 24, 280 + j * 34, 304, 22, "· " + line, 10.5, MUTED))
        els.append(T(x + 24, 400, 304, 20, "三样都能回到原始证据", 9.5, PRIMARY, True))
    els.append(R(64, 480, 1152, 70, TINT, shape="roundRect"))
    els.append(T(88, 494, 1104, 40, "证据包现状：企业端目前只有简历快照、申请状态和处理意见；任务提交、复盘报告、证书编号与发证机构的证据包是试点建设内容，尚未上线。", 9.5, MUTED, False, line=140))
    els += BAND("匹配度 80 且无缺失维度才可投递；60—79 补强，低于 60 学习。平台不承诺就业率，不把匹配度当录用结论。", y=570)
    els += FOOT(18)
    return page(18, "就业验证：企业看三样材料，平台不替企业录用", "content", "three_column_cards", WHITE, els,
                "就业材料三件套、证据包现状与投递门禁。", [])


if __name__ == "__main__":
    items = [p10(), p11(), p12(), p13(), p14(), p15(), p16(), p17(), p18()]
    for i, pg in enumerate(items, 10):
        meta = {"title": pg["title"], "type": pg["type"], "layout": pg["layout"],
                "brief": pg["_brief"], "image_queries": pg["_image_queries"]}
        save(i, pg, meta)
