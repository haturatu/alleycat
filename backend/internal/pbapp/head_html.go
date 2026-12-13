package pbapp

import "github.com/pocketbase/pocketbase/core"

func registerHeadHTMLPermissions(app core.App) {
	check := func(e *core.RecordRequestEvent) error {
		if !e.HasSuperuserAuth() && (e.Auth == nil || e.Auth.GetString("role") != "admin") &&
			e.Record.GetString("head_html") != e.Record.Original().GetString("head_html") {
			return e.ForbiddenError("Only administrators can change Head HTML.", nil)
		}
		return e.Next()
	}
	app.OnRecordCreateRequest("settings").BindFunc(check)
	app.OnRecordUpdateRequest("settings").BindFunc(check)
}
