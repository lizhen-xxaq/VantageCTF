function updatescores () {
    $.get(script_root + '/matrix/scores', function (data) {
        var teams = data;
        if (typeof data === 'string') {
            try { teams = JSON.parse(data); } catch (e) { teams = []; }
        }
        var $tb = $('#scoreboard > tbody');
        $tb.empty();
        if (!teams || !teams.length) {
            var cols = 4 + (challenges ? challenges.length : 0);
            $tb.append('<tr><td colspan="' + cols + '" style="text-align:center;color:var(--t2);padding:28px !important;">暂无排名数据</td></tr>');
            return;
        }
        for (var i = 0; i < teams.length; i++) {
            var aff = teams[i].affiliation || '—';
            var name = htmlentities(teams[i]['name'] || '');
            var score = teams[i].score;
            var row;
            if (teams[i].userid !== '' && teams[i].userid != null) {
                row = '<tr><td>' + (i + 1) + '</td>' +
                    '<td class="team-name"><a href="/users/' + teams[i].userid + '">' + name + '</a></td>' +
                    '<td class="aff">' + htmlentities(aff) + '</td>' +
                    '<td class="pts">' + score + '</td>';
            } else {
                row = '<tr><td>' + (i + 1) + '</td>' +
                    '<td class="team-name"><a href="/teams/' + teams[i].teamid + '">' + name + '</a></td>' +
                    '<td class="aff">' + htmlentities(aff) + '</td>' +
                    '<td class="pts">' + score + '</td>';
            }
            var chalids = [];
            for (var k = 0; k < (teams[i].solves || []).length; k++) {
                var part = String(teams[i].solves[k]).split('-')[0];
                chalids.push(parseInt(part, 10));
            }
            for (var j = 0; j < challenges.length; j++) {
                if (chalids.indexOf(challenges[j].id) !== -1) {
                    row += '<td class="mark">✔</td>';
                } else {
                    row += '<td class="mark">·</td>';
                }
            }
            row += '</tr>';
            $tb.append(row);
        }
    });
}
function update() { updatescores(); }
update();
