import datetime


def get_formatted_current_time():
    now = datetime.datetime.now()
    formatted_string = now.strftime("%Y年%m月%d日 %H:%M:%S")
    return formatted_string


current_time_str = get_formatted_current_time()
print(f"当前时间是: {current_time_str}")
